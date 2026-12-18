"""Índice unificado de fontes e interpretações. Não contém estado de partidas."""
from collections import Counter
from hashlib import sha256
from pathlib import Path
import re

NOTEBOOK = Path(__file__).resolve().parents[1]/'REGRAS_BOT.md'
SCHEMA = """
CREATE TABLE knowledge(
    id TEXT PRIMARY KEY, kind TEXT NOT NULL, status TEXT NOT NULL, title TEXT NOT NULL,
    body TEXT NOT NULL, source TEXT NOT NULL, locator TEXT NOT NULL,
    image TEXT REFERENCES images(id), digest TEXT NOT NULL
);
CREATE TABLE knowledge_cards(
    entry TEXT REFERENCES knowledge(id), tts INTEGER REFERENCES cards(tts),
    relation TEXT NOT NULL, PRIMARY KEY(entry,tts,relation)
);
CREATE INDEX knowledge_by_card ON knowledge_cards(tts,entry);
CREATE TABLE knowledge_scenarios(
    entry TEXT REFERENCES knowledge(id), scenario TEXT REFERENCES scenarios(id),
    PRIMARY KEY(entry,scenario)
);
CREATE INDEX knowledge_by_scenario ON knowledge_scenarios(scenario,entry);
CREATE VIRTUAL TABLE knowledge_search USING fts5(
    id UNINDEXED, title, body, tokenize='unicode61 remove_diacritics 2'
);
"""
# O estado do cabeçalho é independente do estado do texto da carta.
READINGS = {'OCR':'ocr_pendente', 'catálogo':'catalogo', 'acervo':'acervo',
            'errata':'errata_proprietario', 'revisão visual':'revisao_visual',
            'leitura visual':'leitura_visual', 'ilustração':'sem_texto', 'título do verso':'titulo'}
TAGS = {'dúvida':'duvida','interpretação':'interpretacao','convenção':'convencao',
        'hipótese':'hipotese','síntese':'sintese','regra da mesa':'regra_da_mesa'}


def digest(text):
    return sha256(text.encode('utf8')).hexdigest()


def links(text, archive, ids):
    # Somente # indica número de arquivo. Não confundir páginas, valores,
    # números de manchetes ou de verbetes com identificadores de cartas.
    refs = set()
    for hit in re.finditer(r'#(\d{1,3})\b(?:\s*(?:a|–|—|-)\s*#?(\d{1,3})\b)?',text):
        first = int(hit[1])
        last = int(hit[2] or first)
        if not first<=last or first not in archive or last not in archive:
            raise ValueError(('Referência ao arquivo',hit[0]))
        refs.update(archive[n] for n in range(first,last+1))
    refs.update(n for n in map(int,re.findall(r'(?<![\w.])\d{4,7}(?!\w|\.\d)',text)) if n in ids)
    return refs


def notebook(text):
    """Uma linha de estudo por registro, conservando o cabeçalho das tabelas."""
    title, header = '', ''
    for i,line in enumerate(text.splitlines(),1):
        body = line.strip()
        if body.startswith('#'):
            title, header = body.lstrip('# ').strip(), ''
            continue
        if not body:
            header = ''
            continue
        if body.startswith('|'):
            if re.fullmatch(r'[|: \-]+',body):
                continue
            if not header:
                header = body
                continue
            body = header+'\n'+body
        else:
            header = ''
        tag = re.match(r'^(?:- )?\*\*([^*]+)\*\*',body)
        status = TAGS.get(tag[1].casefold()) if tag else None
        if not status and title.startswith('Hipóteses'):
            status = 'hipotese'
        # Uma anotação antiga não herda validação pela presença de uma citação.
        yield i,title,body,status or 'anotacao'


def build(db,cards,scenarios,rules):
    archive = {c['number']:c['tts'] for c in cards.values() if 'number' in c}
    ids = set(map(int,cards))
    decks = {}
    for scene,s in scenarios.items():
        for node in s['board']['map_nodes']:
            decks.setdefault(('encontro',node['node_name']),set()).add(scene)
        for kind,field in [('terror','terror_deck'),('anomalia','anomaly_deck')]:
            name = s['setup'].get(field)
            if name:
                decks.setdefault((kind,name),set()).add(scene)
    records = []
    def add(key,kind,status,title,body,source,locator,*,image=None,card=None,related=None,scene=None):
        if not body and status!='sem_texto':
            raise ValueError(('Registro vazio',key))
        signature = digest(body)
        db.execute('INSERT INTO knowledge VALUES(?,?,?,?,?,?,?,?,?)',
                   (key,kind,status,title,body,source,locator,image,signature))
        db.execute('INSERT INTO knowledge_search VALUES(?,?,?)',(key,title,body))
        refs = set(related or ())
        if card is not None:
            db.execute('INSERT INTO knowledge_cards VALUES(?,?,?)',(key,card,'origem'))
            refs.discard(card)
        db.executemany('INSERT INTO knowledge_cards VALUES(?,?,?)',
                       [(key,n,'mencao') for n in sorted(refs)])
        linked = refs | ({card} if card is not None else set())
        groups = {scene} if scene else set()
        for n in linked:
            c = cards[str(n)]
            group = c.get('scenario') or c.get('group')
            if group in scenarios:
                groups.add(group)
            groups.update(decks.get((c['kind'],c['name']),()))
        db.executemany('INSERT INTO knowledge_scenarios VALUES(?,?)',
                       [(key,s) for s in sorted(groups)])
        # O conteúdo das fontes primárias já está no JSON. Evitar replicá-lo.
        entry = dict(id=key,kind=kind,status=status,title=title,source=source,locator=locator,
                     digest=signature,mentions=sorted(refs),scenarios=sorted(groups))
        if card is not None:
            entry['tts']=card
        if kind in ('caderno','sintese','cabecalho','cenario'):
            entry['text']=body
        records.append(entry)

    for c in cards.values():
        n,title = c['tts'],c['name']
        if 'number' in c:
            title=f"#{c['number']} · {title}"
        for side,d in c['sides'].items():
            mentions = [archive[x['target']] for x in c.get('citations',[]) if x['side']==side]
            add(f'carta:{n}:{side}','carta',READINGS[d['source']],title,d['text'],d['source'],
                f'cards.{n}.sides.{side}',card=n,image=d['image'],related=mentions)
        if 'verifiedHeader' in c:
            h=c['verifiedHeader']
            body=f"{h['typeLine']} · Mãos {h['hands']} · Custo de horror {h['horrorCost']}"
            if h['health'] is not None:
                body+=f" · Vida {h['health']} · Sanidade {h['sanity']}"
            add(f'cabecalho:{n}','cabecalho','revisao_parcial',title,body,'tools/bens.py',
                f'cards.{n}.verifiedHeader',card=n,image=c['sides']['Face']['image'])
        for i,note in enumerate(c.get('notes',[]),1):
            add(f'arquivo:{c["number"]}:{i}','sintese','sintese',title,note,'tools/arquivo.py',
                f'NOTES[{c["number"]}][{i-1}]',card=n,related=links(note,archive,ids))
    for page in rules['pages']:
        add(f'livro:{page["pdf"]}:{page["page"]}','manual','transcricao',page['name'],page['text'],
            page['book'],f'{page["pdf"]}.pdf#page={page["page"]}')
    for v in rules['glossary']:
        add('verbete:'+v['id'],'glossario','transcricao',v['term'],v['definition'],
            'rules.glossary',v['id'])
    for ref in rules['references']:
        add('referencia:'+ref['id'],'referencia','transcricao',ref['title'],ref['text'],
            'rules.references',ref['id'])
    for key,s in scenarios.items():
        setup=s['setup']
        body='\n'.join([s['space'],setup['setup_notes'] or '',setup['monster_deck_text'],
                        setup['reckoning_text'],'Códice inicial '+', '.join('#'+str(x) for x in s['codex'])])
        add('cenario:'+key,'cenario','preparo',s['name'],body,'scenarios',key,scene=key,
            card=s['tts'],related=[archive[x] for x in s['codex']])
    original=NOTEBOOK.read_text('utf8')
    db.execute('INSERT INTO meta VALUES(?,?)',('notebook_sha256',digest(original)))
    # Atribuir só menções exatas, com nomes compostos de bens sem homônimos.
    names=Counter(c['name'].casefold() for c in cards.values())
    assets={c['tts']:re.compile(r'(?<!\w)'+re.escape(c['name'])+r'(?!\w)')
            for c in cards.values() if 'verifiedHeader' in c and
            len(c['name'].split())>=2 and names[c['name'].casefold()]==1}
    seen=set()
    for line,title,body,status in notebook(original):
        key='caderno:'+digest(title+'\n'+body)
        if key in seen:
            raise ValueError(('Anotação repetida no mesmo tópico',title,line))
        seen.add(key)
        refs=links(body,archive,ids)
        if title.count('#')==1:
            refs.update(links(title,archive,ids))
        refs.update(n for n,pattern in assets.items() if pattern.search(body))
        # O tópico vincula mesmo as notas de preparação sem número do arquivo.
        scene=next((s for s,data in scenarios.items() if data['name'] in title),None)
        if 'Azathoth' in title:
            scene='azatoth-se-aproxima'
        add(key,'caderno',status,title,body,NOTEBOOK.name,'L'+str(line),related=refs,scene=scene)
    totals=dict(Counter(r['kind'] for r in records))
    unique_ocr=db.execute("SELECT count(DISTINCT image) FROM sides WHERE source='OCR'").fetchone()[0]
    return dict(notebookSha256=digest(original),totals=totals,ocrImages=unique_ocr,entries=records)
