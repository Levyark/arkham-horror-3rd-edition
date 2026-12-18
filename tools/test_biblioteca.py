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
        self.assertEqual(sql('select count(*) from instances').fetchone(),(2467,))
        self.assertEqual(len(self.book['cards']),1343)
        self.assertEqual(sql('select count(*) from sides').fetchone(),(2686,))
        self.assertEqual(sql('select count(*) from images').fetchone(),(1685,))
        self.assertEqual(sql('select count(distinct image) from sides').fetchone(),(1685,))
        self.assertEqual(sql("select count(*) from sides where text='' and source!='ilustração'").fetchone(),(0,))
        self.assertFalse(sql('select image from sides group by image having count(distinct text)>1').fetchall())
        for key,a,b in sql('select id,winocr,tesseract from images'):
            self.assertTrue((IMAGES/(key+'.png')).is_file())
            self.assertIsInstance(json.loads(a),list)
            self.assertIsInstance(json.loads(b),list)

    def test_versions(self):
        def faces(path):
            return Counter((r['tts'],r['source']['FaceURL'],r['source']['BackURL'],r['source'].get('UniqueBack',False),
                            r['source']['NumWidth'],r['source']['NumHeight']) for r in collect(read(path)))
        base = faces(SOURCE)
        for newer in SOURCE.parent.glob('*v9*.json'):
            with self.subTest(save=newer.name):
                self.assertEqual(faces(newer),base)

    def test_errata(self):
        cards = self.book['cards']
        fixes = read(ROOT/'erratas.json')
        self.assertEqual(sorted(IDS),sorted(int(k) for k,v in cards.items() if v['sides']['Face']['source']=='errata'))
        for n in IDS:
            face = cards[str(n)]['sides']['Face']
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
        self.assertIn('warning',cards['712800'])
        self.assertIn('Prevenida',cards['712800']['person']['assets'])
        self.assertIn('Patavinas',cards['712800']['sides']['Back']['text'])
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
        original=NOTEBOOK.read_text('utf8')
        self.assertEqual(kb['notebookSha256'],digest(original))
        self.assertEqual(sql("select value from meta where key='notebook_sha256'").fetchone(),(digest(original),))
        notes={'L'+str(i):(title,body,status) for i,title,body,status in notebook(original)}
        rows=sql("select locator,title,body,status from knowledge where kind='caderno'")
        self.assertEqual({loc:(title,body,status) for loc,title,body,status in rows},notes)
        entries={r['id']:r for r in kb['entries']}
        self.assertEqual(len(entries),len(kb['entries']))
        self.assertEqual(kb['totals'],dict(sql('select kind,count(*) from knowledge group by kind')))
        self.assertEqual(len(entries),sum(kb['totals'].values()))
        self.assertEqual(kb['ocrImages'],sql("select count(distinct image) from sides where source='OCR'").fetchone()[0])
        self.assertEqual(Counter(r['status'] for r in entries.values())['errata_proprietario'],11)
        self.assertEqual(kb['totals']['cabecalho'],100)
        self.assertEqual(kb['totals']['carta'],2686)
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

    def test_anomaly_decks(self):
        import re
        if not (DIR/'revisoes.json').exists():
            return
        expected={
            'Visões da Lua': ([971600,970900,971000,971100,971200,971300,971400,971500,
                               971700,971800,971900,972000],
                              {'Determinação':12,'Influência':9,'Observação':6}),
        }
        for name,(ids,counts) in expected.items():
            deck=[c for c in self.book['cards'].values() if c['kind']=='anomalia' and c['name']==name]
            self.assertEqual(len(deck),len(ids))
            skills=Counter()
            for c in deck:
                n=c['tts']
                number=ids.index(n)+1
                face=c['sides']['Face']
                self.assertEqual(face['source'],'revisão visual')
                self.assertEqual(face['text'].splitlines()[-1],str(number))
                lines=self.db.execute("""select k.body from knowledge k join knowledge_cards r on r.entry=k.id
                    where k.kind='caderno' and r.tts=? and k.body like ?""",
                    (n,'%| '+str(number)+' · '+str(n)+' |%')).fetchall()
                self.assertEqual(len(lines),1,n)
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
            self.assertEqual(skills,counts)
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
        self.assertEqual(len(assets),100)
        headers={n:c['verifiedHeader'] for n,c in assets.items()}
        self.assertEqual(Counter(v['hands'] for v in headers.values()),{0:80,1:15,2:5})
        self.assertEqual(Counter(v['horrorCost'] for v in headers.values()),{0:89,1:8,2:3})
        self.assertEqual(sum(v['health'] is not None for v in headers.values()),19)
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

if __name__=='__main__':
    unittest.main()
