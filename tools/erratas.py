"""Importa as onze faces fornecidas pelo dono. Os JPEGs e o texto ficam privados."""
import hashlib, json, os, re, sys
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1] / 'private'
IDS = [700100,707900,706500,710700,705800,706400,700800,706200,710900,710600,712100]
SIGNATURES = 'd600d79dec 3e9c5b356d 14d57cb8f1 f9ce997958 7b04db8690 4ea09a4ce4 286f09a623 ab17262522 2e2fd0bb7a 8a198dd039 2f4072ad33'.split()
NAMES = ['Agnes Baker']+["Atraída pelas Brumas","Manter a Escuridão Afastada","Guerra de Desgaste","Preparado para Qualquer Coisa","Signum Crucis","A Voz do Mensageiro","Cobrando Favores","Herança de Família","Retrato de Sophie","Mais Fortes Juntos"]
TRAITS = [None,'Inato','Encantamento','Inato','Inato','Inato','Inata','Estoque','Ganha-Pão','Curiosidade','Inato']

def save(path,data):
    tmp=path.with_suffix('.tmp')
    tmp.write_text(json.dumps(data,ensure_ascii=False,indent=1),encoding='utf8')
    os.replace(tmp,path)

def prepare(folder):
    records={}
    for i,(num,name,signature) in enumerate(zip(IDS,NAMES,SIGNATURES),1):
        src=folder/f'image-{i}.jpg'
        digest=hashlib.sha256(src.read_bytes()).hexdigest()
        if not digest.startswith(signature):
            raise ValueError(f'Anexo inesperado para {name}')
        image=f'errata-{num}-{signature}.webp'
        with Image.open(src) as im:
            im.convert('RGB').save(ROOT/'art'/image,lossless=True,method=4)
        records[str(num)]=dict(name=name,image=image,sha256=digest,attachment=i)
    save(ROOT/'erratas.json',records)

def apply(catalog):
    if not (ROOT/'erratas.json').exists():return catalog
    records=json.loads((ROOT/'erratas.json').read_text('utf8'))
    for n,name,trait in zip(IDS,NAMES,TRAITS):
        item=records[str(n)]
        if name!=item['name'] or not (ROOT/'art'/item['image']).exists():
            raise ValueError('Errata incompleta para '+name)
        if n==700100:
            hero=catalog['people']['agnes-baker']
            hero['skills']['Observação']=2
            face=hero['faces'][0]
            face['text']=re.sub('Observação: [0-9]+','Observação: 2',face['text'])
            face['source']='image-1.jpg'
        else:
            face=catalog['assets'][name]
            face['traits']=trait
            if n==707900:
                face['text']='Quando você fosse comprar uma ficha do mito, você pode, em vez disso, sofrer um horror direto e colocar uma perdição em seu espaço.'
            if n==706500:
                face['text']='Uma vez por rodada, antes de resolver um efeito de acerto de contas, você pode testar [Conhecimento]−1. Se tiver sucesso, não resolva o efeito do acerto de contas escolhido nessa fase do mito.\n\nMãos: 1 · Custo de horror: 1'
            if n==710900:
                face['text']=face['text'].replace('1$','$1').replace('nesta carta).','nesta carta.)')
            if n==712100:
                face['text']=face['text'].replace('rerrolar um dado','rerrolar até um dado')
        face.update(image=item['image'],tts=n)
    return catalog

if __name__=='__main__':
    if len(sys.argv)>1:prepare(Path(sys.argv[1]))
    catalog=ROOT/'catalog.json'
    save(catalog,apply(json.loads(catalog.read_text('utf8'))))
