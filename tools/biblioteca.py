"""Inventário completo TTS. Nenhum download ou execução de Lua."""
from pathlib import Path
import os, json, hashlib, re
from collections import defaultdict
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageOps
from erratas import ROOT, save
DOCS=ROOT.parents[1]
TTS=Path(os.getenv('AH_TTS',DOCS/'My Games/Tabletop Simulator'))
SOURCE=Path(os.getenv('AH_SAVE',TTS/'Saves/Arkham Horror PT BR/Lançamentos/Release 1.1 (Versão 1).json'))
ACERVO=Path(os.getenv('AH_ACERVO',DOCS/'antigravity/Acervo-do-Projeto-Arkham'))
DIR=ROOT/'biblioteca'
# Destino dos arquivos gerados. gerar_base.py aponta para uma pasta separada.
OUT=Path(os.getenv('AH_BASE_SAIDA',DIR))
IMAGES=DIR/'faces'
OCR=DIR/'ocr'
def read(path):
    return json.loads(path.read_text('utf-8-sig'))

def generated(name):
    """Um intermediário recém-gerado tem prioridade sobre o que está em uso."""
    return OUT/name if (OUT/name).exists() else DIR/name

def replacements():
    """Imagens corrigidas depois do save de origem. Ver trocas_imagem.json."""
    rows={(r['tts'],r['lado']):r for r in read(DIR/'trocas_imagem.json')}
    for r in rows.values():
        path=IMAGES/(r['imagem']+'.png')
        if not path.exists() or hashlib.sha256(path.read_bytes()).hexdigest()!=r['sha256']:
            raise ValueError(('Imagem trocada ausente ou alterada',r['tts'],r['lado']))
    return rows

def collect(savefile):
    cards=[]
    def visit(o,path,parents):
        guid=o.get('GUID','')
        name=o.get('Nickname','').strip()
        if o['Name']=='Deck':
            assert o['DeckIDs']==[x['CardID'] for x in o['ContainedObjects']],path
        if 'CardID' in o:
            cid=o['CardID']
            cards.append(dict(path=path,guid=guid,tts=cid,name=name,notes=o.get('GMNotes',''),description=o.get('Description',''),
                parents=parents,source=o['CustomDeck'][str(cid//100)]))
        elif o['Name'] in ['Card','CardCustom']:
            raise ValueError(path)
        parents=parents+[[guid,name,o['Name']]]
        for prop in ['ContainedObjects','States','ChildObjects']:
            children=o.get(prop,[])
            for i,child in (children.items() if isinstance(children,dict) else enumerate(children)):
                visit(child,f'{path}/{prop}/{i}',parents)
    for i,o in enumerate(savefile['ObjectStates']):
        visit(o,str(i),[])
    return cards

def inventory():
    data=read(SOURCE)
    cache={p.stem[-40:].upper():p for p in (TTS/'Mods/Images').glob('*') if p.is_file()}
    fixes=read(ROOT/'erratas.json')
    swaps=replacements()
    instances=collect(data)
    cards={}
    faces={}
    groups=defaultdict(list)
    for row in instances:
        n=row['tts']
        d=row.pop('source')
        card={}
        for side in ['Face','Back']:
            code=d[side+'URL'].rstrip('/').split('/')[-1].upper()
            if not re.fullmatch('[0-9A-F]{40}',code) or code not in cache:raise ValueError((n,side,code))
            cols,rows,index=(d['NumWidth'],d['NumHeight'],n%100) if side=='Face' or d.get('UniqueBack') else (1,1,0)
            assert 0<=index<cols*rows
            key=f'{code}-{cols}-{rows}-{index}'
            if side=='Face' and str(n) in fixes:
                fix=fixes[str(n)]
                assert row['name']==fix['name']
                key='errata-'+fix['sha256']
            errata=str(n) in fixes and side=='Face'
            swap=swaps.get((n,side))
            if swap:
                if key!=swap['do_save']:
                    raise ValueError(('A troca não corresponde ao save',n,side,key))
                key=swap['imagem']
                code,*grid=re.fullmatch(r'([0-9A-F]{40})-(\d+)-(\d+)-(\d+)',key).groups()
                cols,rows,index=map(int,grid)
            card[side]=key
            if key not in faces:
                faces[key]=dict(ugc=code,cols=cols,rows=rows,index=index,errata=errata)
                if not (IMAGES/(key+'.png')).exists():
                    source=ROOT/'art'/fix['image'] if faces[key]['errata'] else cache[code]
                    groups[str(source)].append((key,cols,rows,index))
        if n in cards:assert cards[n]==card,n
        cards[n]=card
    unused=swaps.keys()-{(n,side) for n in cards for side in cards[n]}
    assert not unused,unused
    report=dict(sha256=hashlib.sha256(SOURCE.read_bytes()).hexdigest(),instances=instances,cards=cards,faces=faces)
    save(OUT/'origens.json',report)
    print('Instâncias, CardIDs, imagens e fontes a recortar:',len(instances),len(cards),len(faces),len(groups),flush=True)
    return groups

def crop_group(job):
    path,records=job
    with Image.open(path) as src:
        for key,cols,rows,i in records:
            x=i%cols;y=i//cols
            w=src.width/cols;h=src.height/rows
            im=src.crop(tuple(round(v) for v in (x*w,y*h,(x+1)*w,(y+1)*h))).convert('RGB')
            out=IMAGES/(key+'.png')
            tmp=out.with_suffix('.tmp')
            im.save(tmp,'PNG',compress_level=1)
            tmp.replace(out)
            recognize(key,im)
    return len(records)

def recognize(key,im=None):
    from winocr import recognize_pil_sync
    out=OCR/(key+'.json')
    if out.exists():return 1
    if im is None:im=Image.open(IMAGES/(key+'.png'))
    size=im.size
    scale=min(2,1950/max(im.size))
    im=im.resize(tuple(round(scale*v) for v in im.size),Image.Resampling.LANCZOS)
    im=ImageOps.autocontrast(im.convert('L'),cutoff=1)
    text=recognize_pil_sync(im,'pt-BR')
    lines=[]
    for line in text['lines']:
        boxes=[w['bounding_rect'] for w in line['words']]
        if not boxes:continue
        rect=[round(f(b[k]+(b[d] if d else 0) for b in boxes)/scale) for k,d,f in [('x',None,min),('y',None,min),('x','width',max),('y','height',max)]]
        lines.append([*rect,line['text']])
    save(out,dict(size=size,lines=lines))
    return 1

def scan():
    for folder in [IMAGES,OCR]:folder.mkdir(parents=True,exist_ok=True)
    groups=inventory()
    with ProcessPoolExecutor(max_workers=3) as pool:
        for i,n in enumerate(pool.map(crop_group,groups.items(),chunksize=2)):
            if i%100==0:print(i,'fontes processadas',flush=True)
        missing=[k for k in read(generated('origens.json'))['faces'] if not (OCR/(k+'.json')).exists()]
        print('Retomadas',sum(pool.map(recognize,missing)),flush=True)
    print('OCR finalizado',flush=True)

if __name__=='__main__':
    scan()
