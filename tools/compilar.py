"""Gera uma base de estudo isolada do servidor, com índice e exportação portátil."""
import hashlib
import json
import re
from pathlib import Path
import sqlite3

from biblioteca import DIR, ROOT, SOURCE, read, save
from arquivo import TITLES, NOTES, ECHO_TESTS, citations
from bens import verify_header
import conhecimento
from fontes import Sources, SHEETS
from preparo import event_groups
from banquete import ARCHIVE_AREAS, encounter
import codice_spec
import habilidades_spec
import mundo_spec
import encontros_spec
import orquestrador_spec
from trechos import split, hints, test_skills, validate_review
from tabletop import export as export_tabletop

SCHEMA = """
PRAGMA foreign_keys=ON;
CREATE TABLE meta(key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE images(id TEXT PRIMARY KEY, origin TEXT, width INT, height INT, winocr TEXT, tesseract TEXT, symbols TEXT);
CREATE TABLE scenarios(id TEXT PRIMARY KEY, title TEXT, family TEXT, area TEXT, space TEXT, data TEXT);
CREATE TABLE cards(tts INTEGER PRIMARY KEY, kind TEXT, title TEXT, deck TEXT, number INTEGER UNIQUE,
                   scenario TEXT REFERENCES scenarios, area TEXT, ref TEXT, data TEXT);
CREATE INDEX by_kind ON cards(kind,scenario);
CREATE TABLE instances(path TEXT PRIMARY KEY, tts INT REFERENCES cards, guid TEXT, name TEXT, parents TEXT, notes TEXT, description TEXT);
CREATE INDEX by_tts ON instances(tts);
CREATE TABLE sides(tts INT REFERENCES cards, side TEXT CHECK(side IN ('Face','Back')), image TEXT REFERENCES images,
                   text TEXT, source TEXT, hints TEXT, PRIMARY KEY(tts,side));
CREATE TABLE sections(tts INT REFERENCES cards, position INT, label TEXT, mode TEXT, body TEXT, skills TEXT,
                      hints TEXT, program TEXT, details TEXT, PRIMARY KEY(tts,position));
CREATE TABLE events(tts INT REFERENCES cards, space TEXT, doom INT CHECK(doom>0), PRIMARY KEY(tts,space));
CREATE TABLE citations(number INT REFERENCES cards(number), side TEXT, target INT REFERENCES cards(number), context TEXT);
CREATE INDEX by_target ON citations(target);
CREATE TABLE startup(scenario TEXT REFERENCES scenarios, number INT REFERENCES cards(number), PRIMARY KEY(scenario,number));
CREATE TABLE codex_rules(number INT PRIMARY KEY REFERENCES cards(number), scenario TEXT, role TEXT, data TEXT);
CREATE TABLE codex_transitions(number INT REFERENCES cards(number), position INT, side TEXT, gatilho TEXT, tipo TEXT, alvo INT, condicao TEXT, escolha TEXT, PRIMARY KEY(number,position));
CREATE TABLE codex_externals(number INT REFERENCES cards(number), position INT, categoria TEXT, acao TEXT, alvo TEXT, detalhe TEXT, card_ids TEXT, PRIMARY KEY(number,position));
CREATE TABLE card_abilities(id TEXT PRIMARY KEY, tts INTEGER NOT NULL REFERENCES cards(tts), side TEXT NOT NULL CHECK(side IN ('Face','Back')), kind TEXT NOT NULL, category TEXT NOT NULL, optional INTEGER NOT NULL CHECK(optional IN (0,1)), limit_type TEXT NOT NULL, aviso TEXT NOT NULL, data TEXT NOT NULL);
CREATE INDEX abilities_by_tts ON card_abilities(tts);
CREATE TABLE card_ability_windows(ability_id TEXT NOT NULL REFERENCES card_abilities(id), window TEXT NOT NULL, PRIMARY KEY(ability_id, window));
CREATE INDEX abilities_by_window ON card_ability_windows(window);
CREATE TABLE monster_rules(tts INTEGER PRIMARY KEY REFERENCES cards(tts), forma TEXT NOT NULL, subtipo TEXT NOT NULL, ativacao TEXT NOT NULL, aparecimento TEXT NOT NULL, espolio INTEGER NOT NULL CHECK(espolio IN (0,1)), data TEXT NOT NULL);
CREATE TABLE condition_rules(tts INTEGER PRIMARY KEY REFERENCES cards(tts), grupo TEXT NOT NULL, lado_inicial TEXT NOT NULL, oculta INTEGER NOT NULL CHECK(oculta IN (0,1)), data TEXT NOT NULL);
CREATE TABLE headline_rules(tts INTEGER PRIMARY KEY REFERENCES cards(tts), categoria TEXT NOT NULL, rumor INTEGER NOT NULL CHECK(rumor IN (0,1)), deck TEXT NOT NULL, data TEXT NOT NULL);
CREATE TABLE encounter_cards(tts INTEGER PRIMARY KEY REFERENCES cards(tts), kind TEXT NOT NULL, deck TEXT NOT NULL, mode TEXT NOT NULL, scenario TEXT, retorno_carta TEXT NOT NULL, data TEXT NOT NULL);
CREATE TABLE encounter_sections(tts INTEGER NOT NULL REFERENCES cards(tts), position INTEGER NOT NULL, label TEXT NOT NULL, mode TEXT NOT NULL, interacao_tipo TEXT NOT NULL, desfecho_oculto INTEGER NOT NULL CHECK(desfecho_oculto IN (0,1)), menciona_sanford INTEGER NOT NULL CHECK(menciona_sanford IN (0,1)), data TEXT NOT NULL, PRIMARY KEY(tts, position));
CREATE INDEX encounter_sections_by_mode ON encounter_sections(mode, interacao_tipo);
CREATE TABLE rules(book TEXT, page INTEGER, title TEXT, text TEXT, PRIMARY KEY(book,page));
CREATE TABLE glossary(id TEXT PRIMARY KEY, term TEXT, definition TEXT);
CREATE TABLE sources(dataset TEXT, position INT, data TEXT, PRIMARY KEY(dataset,position));
CREATE VIRTUAL TABLE search USING fts5(tts UNINDEXED, side UNINDEXED, title, body, tokenize='unicode61 remove_diacritics 2');
"""
# Mesmo recorte físico, referências internas distintas no catálogo.
SHARED = {(991100,'Face'):707200, (991300,'Face'):705000, (712800,'Back'):704600,
          (91700,'Back'):91500, (92300,'Back'):92100}

def encode(obj):
    return json.dumps(obj,ensure_ascii=False,separators=(',',':'))

def strings(*lines):
    return '\n'.join(str(x).strip() for x in lines if x)

def card_text(row, monster, side):
    name = row['name']
    if monster and name:
        name = name.split(' / ')[-1 if side=='Face' else 0]
    attrs = []
    for k,label in [('cost','Custo'),('hands','Mãos'),('horror_cost','Custo de horror'),
                    ('health','Vida'),('sanity','Sanidade')]:
        if row[k] is not None and (row[k] or k=='cost'):
            attrs.append(f'{label} {row[k]}')
    if monster:
        if side=='Back':
            attrs.append('Movimento '+str(monster['speed']))
        else:
            for k,label in [('health_raw','Vida'),('damage','Dano'),('horror','Horror'),
                            ('attack_skill','Ataque'),('attack_mod','Modificador de ataque'),
                            ('evade_skill','Evasão'),('evade_mod','Modificador de evasão')]:
                if monster[k] is not None:
                    attrs.append(f'{label} {monster[k]}')
    label = row['type_line']
    if monster and label:
        label = label.split(' / ')[-1 if side=='Face' else 0]
    return strings(name,label,' · '.join(attrs),row['text'],row['flavor'])

def transcription(a, side, key, sources, raw):
    n = a['tts']
    back = side=='Back'
    if back and key in sources.art:
        return '', 'ilustração'
    if back and key in sources.backs:
        return sources.backs[key], 'título do verso'
    if 'person' in a:
        p = a['person']
        face = next(x for x in p['faces'] if x['side']==('back' if back else 'front'))
        if n==706700 and back and face['text'].startswith('Wendy Adams\n'):
            # A imagem do mod identifica Patrice. Preservar o catálogo em person.faces.
            return face['text'].replace('Wendy Adams\n','Patrice Hathaway\n',1), 'leitura visual'
        return face['text'], 'errata' if key.startswith('errata-') else 'catálogo'
    if 'asset' in a:
        asset = a['asset']
        if back and 'reverse' not in asset:
            owners = {(p['name'].replace(' · RE',''),p['occupation']) for p in sources.people.values()
                      if asset['name'] in p['assets']}
            if len(owners)==1:
                return strings(*next(iter(owners))), 'catálogo'
        else:
            face = asset['reverse'] if back != (n==707100) else asset
            traits = face.get('traits') or next((x['traits'] for x in sources.db['starting_asset_sides']
                                               if x['name']==face['name'] and x['type']==face['type']),None)
            label = ' — '.join(filter(None,[face['type'],traits]))
            return strings(face['name'],label,face['text']), 'errata' if key.startswith('errata-') else 'catálogo'
    if a.get('ref'):
        ref = a['ref']
        index = 0
        if a['kind']=='monstro':
            index = 0 if back else 1
        if a['kind']=='condição':
            if n==103200 and back:
                ref='fatigado'
            elif not back:
                index=a['variant']
        if index is not None:
            row = sources.sides[ref][index]
            return card_text(row,a.get('monster'),side), 'acervo'
    if n==27100 and not back:
        return strings('60 · Tsathoggua','Monstro Épico — Ancião','Enorme, Espreitador — Devolva uma ficha de [Explosão de portais] para o repositório do mito.'), 'leitura visual'
    return strings(*(line[4] for line in raw['lines'])), 'OCR'

def load_image(key, origin, db):
    raw = read(DIR/'ocr'/(key+'.json'))
    other = read(DIR/'tesseract'/(key+'.json'))['lines']
    raw['symbols'] = read(DIR/'simbolos'/(key+'.json'))
    db.execute('INSERT INTO images VALUES(?,?,?,?,?,?,?)',
               (key,encode(origin),*raw['size'],encode(raw['lines']),encode(other),encode(raw['symbols'])))
    return raw

def add_card(db, row, keys, src, images, programs, prior, revisions):
    n = row['tts']
    a = src.classify(row,keys)
    if n in (51800,51900) or 589801<=n<=589806:
        a['initialSide']='Back'
        a['warning']='A condição começa em Back. A face física Face revela a dívida do Pacto e contém spoilers.'
    elif a['kind']=='condição' and a.get('ref') in ('maculado','procurado'):
        a['initialSide']='Back'
        a['warning']='A condição começa em Back. Mantenha Face oculta até resolver a instrução de virar.'
    if a['kind'] in ('manchete','condição') and (n,None) in programs:
        a['ops'] = programs.pop((n,None))
    sides = {}
    for side,key in keys.items():
        shared = SHARED.get((n,side))
        if key in revisions:
            review = revisions[key]
            text,origin = review['text'] if isinstance(review,dict) else review, 'revisão visual'
        elif shared:
            same = prior[str(shared)]['sides'][side]
            assert same['image']==key
            text,origin = same['text'],same['source']
            if n==712800:
                a['warning']='O save usa o verso da Wendy original. O catálogo da variante RE tem bens e história diferentes.'
        else:
            text,origin = transcription(a,side,key,src,images[key])
        if not text and origin!='ilustração':
            raise ValueError((n,side,origin))
        if a['kind']=='bem inicial' and side=='Face':
            text,a['verifiedHeader']=verify_header(n,text)
        sides[side] = dict(image=key,text=text,source=origin,hints=hints(text))
    if 'number' in a:
        number = a['number']
        sheet,title = TITLES[number]
        if number in ECHO_TESTS:
            zone,skill = ECHO_TESTS[number]
            a['attachment'] = dict(zone=zone,skill=skill,modifier=-2)
        a.update(name=title or 'Sem título na frente', group=SHEETS[sheet][1] if sheet else None,
                 notes=NOTES.get(number,[]),citations=[link for side,d in sides.items()
                 for link in citations(number,side,d['text'])])
    number = a.get('number')
    if number in ARCHIVE_AREAS:
        a['area'] = ARCHIVE_AREAS[number]
        parts = split(dict(a,kind='encontro'),images[keys['Face']],src.areas)
    else:
        parts = split(a,images[keys['Face']],src.areas)
    revised = revisions.get(keys['Face'])
    if isinstance(revised,dict):
        assert parts and len(parts)==len(revised['sections']),n
        for p,r in zip(parts,revised['sections']):
            # As opções dos encontros complexos têm título próprio, extraído pelo OCR.
            # Conservar a leitura bruta em printed e usar a conferida em label.
            if p['mode']=='escolha' and p['index']>1 and p['label']!=r['label']:
                assert r['label'].strip() and r['label']+'\n'+r['text'] in revised['text'],n
                p['label']=r['label']
            assert p['label']==r['label'] and r['text'].strip() and r['text'] in revised['text'],n
            p.update(text=r['text'],hints=hints(r['text']),reviewed=True)
    for p in parts:
        if re.search(r'\bCarl\s+Sanford\b',p['text'],re.I):
            p['mentionsSanford']=True
        if number in ARCHIVE_AREAS:
            p['plan'] = encounter(number,p['label'])
            if p.get('reviewed'):
                validate_review(p['text'],p['plan'])
            assert sorted(test_skills(p['plan']))==sorted(x['name'] for x in p['skills'])
        ops = programs.pop((n,p['label']),None)
        if ops is not None:
            assert sorted(test_skills(ops))==sorted(x['name'] for x in p['skills']), (n,p)
            if p.get('reviewed'):
                try:
                    validate_review(p['text'],ops)
                except ValueError as exc:
                    raise ValueError((n,p['label'],str(exc))) from exc
            p['ops'] = ops
    db.execute('INSERT INTO cards VALUES(?,?,?,?,?,?,?,?,?)',
        (n,a['kind'],a['name'],a['deck'],a.get('number'),a.get('scenario'),a.get('area'),a.get('ref'),encode(a)))
    for side,d in sides.items():
        db.execute('INSERT INTO sides VALUES(?,?,?,?,?,?)',
                   (n,side,d['image'],d['text'],d['source'],encode(d['hints'])))
        db.execute('INSERT INTO search VALUES(?,?,?,?)',(n,side,a['name'],d['text']))
    for p in parts:
        db.execute('INSERT INTO sections VALUES(?,?,?,?,?,?,?,?,?)',
                   (n,p['index'],p['label'],p['mode'],p['text'],encode(p['skills']),encode(p['hints']),
                    encode(p['ops']) if 'ops' in p else None,encode(p)))
    if 'event' in a:
        db.executemany('INSERT INTO events VALUES(?,?,?)',[(n,spot,count) for spot,count in a['event']['doom']])
    return dict(a,sides=sides,sections=parts)

def offline_view(portable, db):
    # Uma página estática local também funciona via file://, sem servidor HTTP.
    raw = {key:['\n'.join(line[4] for line in json.loads(block)) for block in (win,tes)]
           for key,win,tes in db.execute('SELECT id,winocr,tesseract FROM images')}
    js = 'const biblioteca = '+encode(dict(portable,raw=raw))+';\n'
    for name,content in [('dados.js',js),('index.html',Path(__file__).with_name('consulta.html').read_text('utf8'))]:
        out = DIR/name
        tmp = out.with_suffix('.tmp')
        tmp.write_text(content,encoding='utf8')
        tmp.replace(out)

def compile_library():
    inv = read(DIR/'origens.json')
    if hashlib.sha256(SOURCE.read_bytes()).hexdigest()!=inv['sha256']:
        raise ValueError('O save mudou. Atualize o inventário antes de compilar.')
    src = Sources(inv)
    file = DIR/'revisoes.json'
    revisions = read(file) if file.exists() else {}
    for key,value in revisions.items():
        text = value['text'] if isinstance(value,dict) else value
        assert isinstance(text,str) and text.strip() and key in inv['faces'] and not key.startswith('errata-'),key
    programs = {(r['tts'],r['spot']):r['ops'] for r in read(DIR/'programas.json')}
    temp = DIR/'compilando.sqlite'
    if temp.exists():
        temp.unlink()
    db = sqlite3.connect(temp)
    try:
        db.executescript(SCHEMA+conhecimento.SCHEMA)
        db.execute('INSERT INTO meta VALUES(?,?)',('sha256',inv['sha256']))
        images = {k:load_image(k,v,db) for k,v in inv['faces'].items()}
        for k,scene in src.scenarios.items():
            db.execute('INSERT INTO scenarios VALUES(?,?,?,?,?,?)',
                (k,scene['name'],scene['rule'],scene['area'],scene['space'],encode(scene)))
        occurrences = {}
        for row in inv['instances']:
            occurrences.setdefault(row['tts'],[]).append(row)
        cards = {}
        for n,rows in sorted(occurrences.items()):
            card = add_card(db,rows[0],inv['cards'][str(n)],src,images,programs,cards,revisions)
            cards[str(n)] = card
            for row in rows:
                db.execute('INSERT INTO instances VALUES(?,?,?,?,?,?,?)',
                    (row['path'],n,row['guid'],row['name'],encode(row['parents']),row['notes'],row['description']))
        assert not programs, list(programs)
        event_groups(src.scenarios,src.areas,cards)
        db.executemany('UPDATE scenarios SET data=? WHERE id=?',
                       [(encode(scene),key) for key,scene in src.scenarios.items()])
        db.executemany('INSERT INTO citations VALUES(?,?,?,?)',
            [(card['number'],c['side'],c['target'],c['context']) for card in cards.values()
             for c in card.get('citations',[])])
        for k,scene in src.scenarios.items():
            db.executemany('INSERT INTO startup VALUES(?,?)',[(k,v) for v in scene['codex']])
        rules = read(ROOT/'rules.json')
        rules['references'] = src.db['reference_cards']
        db.executemany('INSERT INTO rules VALUES(:book,:page,:name,:text)',rules['pages'])
        db.executemany('INSERT INTO glossary VALUES(:id,:term,:definition)',rules['glossary'])
        for dataset,records in src.db.items():
            db.executemany('INSERT INTO sources VALUES(?,?,?)',[(dataset,i,encode(r)) for i,r in enumerate(records)])
        codex_bundle = codice_spec.export_codex_bundle(cards)
        for num_str,spec in sorted(codex_bundle['regras'].items(),key=lambda kv:int(kv[0])):
            num=int(num_str)
            db.execute('INSERT INTO codex_rules VALUES(?,?,?,?)',(num,spec['scenario'],spec['role'],encode(spec)))
            for pos,t in enumerate(spec['transitions'],1):
                db.execute('INSERT INTO codex_transitions VALUES(?,?,?,?,?,?,?,?)',
                    (num,pos,t['side'],t['gatilho'],t['tipo'],t['alvo'],t.get('condicao'),t.get('escolha')))
            for pos,ext in enumerate(spec['externals'],1):
                db.execute('INSERT INTO codex_externals VALUES(?,?,?,?,?,?,?)',
                    (num,pos,ext['categoria'],ext['acao'],ext['alvo'],ext['detalhe'],encode(ext.get('card_ids',[]))))
        abilities_bundle = habilidades_spec.export_abilities_bundle(cards)
        for aid,ab in abilities_bundle['habilidades'].items():
            db.execute('INSERT INTO card_abilities VALUES(?,?,?,?,?,?,?,?,?)',
                (aid,ab['tts'],ab['lado'],ab['tipo_carta'],ab['categoria'],int(ab['opcional']),ab['limite']['tipo'],ab['aviso'],encode(ab)))
            for w in ab['janelas']:
                db.execute('INSERT INTO card_ability_windows VALUES(?,?)',(aid,w))
        world_bundle = mundo_spec.export_world_bundle(cards,src.scenarios,src.areas)
        for m in world_bundle['monstros'].values():
            db.execute('INSERT INTO monster_rules VALUES(?,?,?,?,?,?,?)',
                (m['tts'],m['forma_face'],m['subtipo'],m['ativacao']['tipo'],m['aparecimento'],int(m['espolio']),encode(m)))
        for cobj in world_bundle['condicoes'].values():
            db.execute('INSERT INTO condition_rules VALUES(?,?,?,?,?)',
                (cobj['tts'],cobj['grupo'],cobj['lado_inicial'],int(cobj['oculta']),encode(cobj)))
        for hobj in world_bundle['manchetes'].values():
            db.execute('INSERT INTO headline_rules VALUES(?,?,?,?,?)',
                (hobj['tts'],hobj['categoria'],int(hobj['rumor']),hobj['deck'],encode(hobj)))
        encounters_bundle = encontros_spec.export_encounters_bundle(cards,src.areas)
        for cobj in encounters_bundle['cartas'].values():
            db.execute('INSERT INTO encounter_cards VALUES(?,?,?,?,?,?,?)',
                (cobj['tts'],cobj['tipo'],cobj['deck'],cobj['modo'],cobj.get('cenario'),cobj['retorno_carta'],encode(cobj)))
            for sec in cobj['secoes']:
                db.execute('INSERT INTO encounter_sections VALUES(?,?,?,?,?,?,?,?)',
                    (cobj['tts'],sec['indice'],sec['rotulo'],sec['modo'],sec['abertura']['interacao']['tipo'],
                     int(sec['abertura']['desfecho_oculto']),int(bool(sec.get('menciona_sanford'))),encode(sec)))
        study=conhecimento.build(db,cards,src.scenarios,rules,codex_bundle,abilities_bundle,world_bundle,encounters_bundle)
        orchestrator_bundle = orquestrador_spec.export_orchestrator_bundle(
            cards, src.scenarios, src.areas, abilities=abilities_bundle, codex=codex_bundle, world=world_bundle
        )
        print('Conhecimento',study['totals'],'· OCR a conferir',study['ocrImages'])
        db.commit()
        assert db.execute('PRAGMA integrity_check').fetchone()==('ok',)
        assert not db.execute('PRAGMA foreign_key_check').fetchall()
        print('Fontes',db.execute('SELECT source,count(*) FROM sides GROUP BY source').fetchall())
        print('Trechos, programas',db.execute('SELECT count(*), count(program) FROM sections').fetchone())
        portable = dict(version=1,sha256=inv['sha256'],cards=cards,scenarios=src.scenarios,areas=src.areas,
                        instances=inv['instances'],rules=rules,codex=codex_bundle,abilities=abilities_bundle,world=world_bundle,
                        encounters=encounters_bundle,orchestrator=orchestrator_bundle)
        save(DIR/'codice.json',codex_bundle)
        save(DIR/'habilidades.json',abilities_bundle)
        save(DIR/'mundo.json',world_bundle)
        save(DIR/'encontros.json',encounters_bundle)
        save(DIR/'orquestrador.json',orchestrator_bundle)
        biblioteca_out = {k:v for k,v in portable.items() if k not in ('encounters','orchestrator')}
        biblioteca_out['encountersSummary'] = dict(resumo=encounters_bundle['resumo'],mapa_baralhos=encounters_bundle['mapa_baralhos'])
        biblioteca_out['orchestratorSummary'] = orchestrator_bundle['resumo']
        save(DIR/'biblioteca.json',dict(biblioteca_out,knowledge=study))
        save(ROOT/'manchetes.json',{n:c['name'] for n,c in cards.items() if c['kind']=='manchete'})
        offline_view(biblioteca_out,db)
        export_tabletop(portable)
    finally:
        db.close()
    temp.replace(DIR/'arkham.sqlite')
    print('Base privada atualizada',len(cards),'cartas')

if __name__=='__main__':
    compile_library()
