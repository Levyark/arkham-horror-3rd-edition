"""Importador local. Não avalia Lua nem abre URLs do save."""
from pathlib import Path
from collections import Counter
from functools import lru_cache
from PIL import Image, ImageOps, ImageDraw
import json, re, shutil, os, hashlib, math

project=Path(__file__).resolve().parents[1]
docs=project.parent
root=Path(os.getenv('AH_ACERVO', docs/'antigravity/Acervo-do-Projeto-Arkham'))/'arquivo-arkham/dist'
tts=Path(os.getenv('AH_TTS',docs/'My Games/Tabletop Simulator'))
source=Path(os.getenv('AH_SAVE',tts/'Saves/AH BR com IA/Release/Versão 1.1 v8.json'))
out=project/'private'
art=out/'art'
secret=out/'cards'
for d in [art,secret]:d.mkdir(exist_ok=True,parents=True)
def read(f):return json.loads(f.read_text('utf-8-sig'))
def write(f,data):f.write_text(json.dumps(data,ensure_ascii=False,indent=1),'utf8')
s=read(source)
lua=s['LuaScript']
def walk(nodes):
 for obj in nodes:
  yield obj
  yield from walk(obj.get('ContainedObjects',[])+list(obj.get('States',{}).values()))
objs=list(walk(s['ObjectStates']))
by={o['GUID']:o for o in objs if o.get('GUID')}
cache={f.stem[-40:].upper():f for folder in ('Images','Models') for f in (tts/'Mods'/folder).glob('*') if f.is_file()}
missing=set()
def local(url):
 key=url.rstrip('/').split('/')[-1].upper()
 if not re.fullmatch('[0-9A-F]{40}',key):raise ValueError('Recurso fora do formato UGC')
 if key not in cache:missing.add(key)
 return cache.get(key)
@lru_cache(5)
def sheet(path):return Image.open(path).convert('RGB')
def cardimg(o,side):
 n=o['CardID']; d=o['CustomDeck'][str(n//100)]; url=d[side+'URL'];path=local(url)
 if not path:return None
 grid=side=='Face' or d.get('UniqueBack'); cols,rows=(d['NumWidth'],d['NumHeight']) if grid else (1,1)
 idx=n%100 if grid else 0
 assert idx<cols*rows
 name=f'{path.stem[-40:]}-{cols}-{rows}-{idx}.webp'
 if not (secret/name).exists():
  im=sheet(path);w,h=im.width/cols,im.height/rows;x,y=idx%cols*w,idx//cols*h
  crop=im.crop((round(x),round(y),round(x+w),round(y+h)));crop.thumbnail((1500,1900));crop.save(secret/name,quality=92,method=3)
 return name

def copy(src,name):
 path=(root/src).resolve();assert root.resolve() in path.parents
 shutil.copyfile(path,art/name);return name

tiles=[];spots={};locs={};adjacent={}
setup=lua.split('function setup_map(scen_to_build)')[1].split('elseif scen_to_build')[0]
guid=dict(re.findall(r'local (\w+) = getObjectFromGUID\("(\w+)"\)',setup))
for tag,x,z,angle in re.findall(r'(\w+)\.setPosition\(\{([\d.-]+), [\d.]+, ([\d.-]+)\}\)\s+\w+.setRotation\(\{0,(\d+),0\}\)',setup):
 k=guid[tag]; mesh=by[k]['CustomMesh'];x=float(x);z=-float(z);road=len(tiles)>=5
 model='road.obj' if road else 'district.obj';shutil.copyfile(local(mesh['MeshURL']),art/model)
 im=Image.open(local(mesh['DiffuseURL']));im.thumbnail((1536,1536));im.save(art/(k+'.webp'),quality=92)
 if not road:
  kind,label,places=re.search(r'guid = "'+k+r'", kind = "(.)", display = "(.+?)",\s+spaces = \{(.+?)\}',lua).groups()
  locs[tag]=re.findall('"([^"]+)"',places)
  for i,name in enumerate(locs[tag]):
   a=math.radians((30 if kind=='A' else -30)+120*i)
   spots[name]=[round(x+3.65*math.sin(a),2),round(z-3.65*math.cos(a),2),tag]
   adjacent[name]=[other for other in locs[tag] if other!=name]
 else:
  label={'bridge':'Rua com Ponte','scenic':'Rua Arborizada','residential':'Rua Residencial'}[tag.split('_')[0]]+' '+tag[-1];spots[label]=[x,z,'ruas']
 spots[tag]=[x,z,tag];tiles.append(dict(tag=tag,guid=k,label=label,model=model,x=x,z=z,angle=180-int(angle)+(180 if road else 0)))
assert len(tiles)==12
# Cada saída de uma peça hexagonal toca um setor ou a divisa entre dois.
# Os setores têm 120 graus. A tolerância cobre o encaixe manual no save.
for road in tiles[5:]:
 label=road['label'];adjacent[label]=[]
 for tile in sorted(tiles[:5],key=lambda t:math.hypot(t['x']-road['x'],t['z']-road['z']))[:2]:
  x,z=tile['x'],tile['z'];dx,dz=road['x']-x,road['z']-z
  assert 7<math.hypot(dx,dz)<8
  for name in locs[tile['tag']]:
   px,pz,_=spots[name]
   if ((px-x)*dx+(pz-z)*dz)/(3.65*math.hypot(dx,dz))>=math.cos(math.radians(63)):
    adjacent[label].append(name);adjacent[name].append(label)
 assert 2<=len(adjacent[label])<=4
spots['O Futuro']=[18,5,'futuro']
def icon(k,name,side='ImageURL'):
 path=local(by[k]['ContainedObjects'][0]['CustomImage'][side])
 if not path:return None
 with Image.open(path) as im:
  im.thumbnail((256,256));im.save(art/(name+'.webp'),quality=93)
 return name+'.webp'
icons={typ:icon(k,typ) for typ,k in [('Perdição','f807c7'),('Pista','c896e0'),('Anomalia','b27518'),('Terror','51b302'),
 ('Oculto','9b32b8'),('Vida','7d4924'),('Sanidade','047b47'),('Dinheiro','62b807'),('Espólios','752ff0'),
 ('Conhecimento','8357f5'),('Influência','81f4dc'),('Observação','93e102'),('Força','7d11b4'),('Determinação','139c8e')]}
for typ,k in [('Vermelho','9b32b8'),('Verde','e3f5cf'),('Azul','835a57'),('Branco','e87c1d')]:
 icons[typ]=icon(k,typ,'ImageSecondaryURL')
icons['Pistas']=icons['Pista']
copy('arte/arkham-panorama.webp','city.webp')
people={};items=read(root/'acervo/bens/index.json');assets={}
def extra(p):
 return p['expansion']!='Jogo base' or bool(p['variant']) or p['id']=='calvin-wright'
for p in sorted(read(root/'acervo/investigadores/index.json'),key=extra):
 key=p['id'];p['guid']=next((o['GUID'] for o in objs if o['Name']=='CardCustom' and o['Nickname']==p['name']),None);people[key]=p
 p['identity']=key.removesuffix('-re')
 if key.endswith('-re'):p['name']+=' · RE'
 # A citação narrativa começa em outra linha. Preserve as aspas no nome do investigador.
 p['ability']=p['faces'][0]['text'].split('\n“',1)[0].split('Limite de Concentração')[0].strip()
 p['portrait']=copy(p['portrait'],key+'.webp');p['money']=int(re.search(r'\$(\d+)',p['faces'][1]['text'])[1]);
 for face in p['faces']:face['image']=copy(face['image'],key+'-'+face['side']+'.webp')
 p['assets']=[n.replace('Fotografia Misteriosa','Foto Misteriosa') for n in p['assets']]
 a=[n for n in p['assets'] if n not in ('Método Científico','Sonhos Sombrios','O Observador')]
 p['fixed']=a[:-2];p['choices']=[[n] for n in a[-2:]]
 if key in ('calvin-wright','patrice-hathaway'):p['fixed']=a[:2];p['choices']=[[],[a[2]]]
 if key=='winifred-habbamock':p['fixed']=[];p['choices']=[a[:2],a[1:],a[::2]]
 p['assets']=[n for n in p['assets'] if n!='Método Científico']
 for n in p['assets']:
  obj=next((j for j in items if j['name']==n),None)
  if not obj:print('Bem ausente',n);continue
  assets[n]=dict(name=n,image=copy(obj['image'],'bem-'+obj['id']+'.webp'),text=obj['text'],type=obj['type'])
  if obj.get('sides'):
   back=obj['sides'][1]
   assets[n]['reverse']=dict(name=back['name'],image=copy(back['image'],'bem-'+obj['id']+'-verso.webp'),text=back['text'],type=back['type'])
 im=ImageOps.fit(Image.open(art/p['portrait']).convert('RGBA'),(288,388),centering=(.5,.25));mask=Image.new('L',im.size);draw=ImageDraw.Draw(mask);draw.rounded_rectangle((0,0,287,387),radius=130,fill=255);draw.rectangle((0,190,287,387),fill=255);im.putalpha(mask);im.save(art/(key+'-stand.webp'),quality=91)

piles={'eventos':'8044ca','monstros':'cf8cd4','zona_norte':'cf7aaf','centro':'179aa7','zona_leste':'ecbbfd','ribeira':'89409e','distrito_comercial':'98b84c','ruas':'6c7e2b','anomalias':'99a9aa','itens':'fffcc1','aliados':'4ab5cd','feiticos':'d6760d','especiais':'fc0404','condicoes':'385315','pactos':'9c5c41','manchetes':'ab8ce0','arquivo':'74d3de'}
cards={};decks={};labels={}
def register(o,key,deck,name):
 # Índices 1 e 2 da folha 5909: #2 Anomalias e #3 Déjà Vu, respectivamente.
 if deck=='arquivo' and o['CardID'] in (590901,590902):name=str(o['CardID']%100+1)
 card=dict(guid=o['GUID'],name=name,deck=deck,front=cardimg(o,'Face'),back=cardimg(o,'Back'),tts=o['CardID']);cards[key]=card
 if o['CardID']==952300:card['elite']=1
 if deck=='eventos':
  ref=re.search(r'viz_ui=(viz_c_\d+)',o['GMNotes'])[1];nb,e=re.search(ref+r' = \{ nb = "(\w+)", total = \d+, e = \{(.+?)\} \}',lua).groups()
  card.update(nb=nb,doom=[n for n,count in re.findall(r'"(.+?)", (\d+)',e) for _ in range(int(count))],ref=ref)
  assert card['doom'] and all(n in locs[nb] for n in card['doom']),card
for deck,k in piles.items():
 o=by[k];label=o['Nickname'].replace('Vizinhança - ','').strip() or 'Arquivo';labels[deck]=dict(eventos='Eventos',monstros='Monstros',anomalias='Fissura Temporal').get(deck,label);decks[deck]=[]
 for i,c in enumerate(o['ContainedObjects']):
  key=f"{deck}-{i}-{c['GUID']}";decks[deck].append(key);register(c,key,deck,c['Nickname'].strip() or labels[deck])
register(by['ab7eae'],'observador','monstros','O Observador')
register(by['77fd39'],'cenario','cenario','Azathoth se Aproxima')
myth=[]
for k,n in zip(['3fd0e5','51a2f3','781da9','c3e4d9','9af032','e44673','6784ab'],[3,2,2,2,1,1,3]):
 c=by[k]['ContainedObjects'][0];myth.append(dict(name=c['Nickname'],text=c['Description'],count=n,image=icon(k,'mito-'+str(len(myth)))))
rules=read(root/'acervo/regras/index.json');refs=[]
for doc in rules['documents'][:]:
 copy(doc['pdf'],doc['id']+'.pdf');refs.extend(dict(name=page['title'],text=page['text'],book=doc['title'],page=page['number'],pdf=doc['id']) for page in doc['pages'])
write(out/'rules.json',dict(pages=refs,glossary=rules['glossary']))
from erratas import apply as apply_errata
write(out/'catalog.json',apply_errata(dict(tiles=tiles,spots=spots,locs=locs,adjacent=adjacent,icons=icons,people=people,assets=assets,labels=labels,myth=myth)))
write(out/'game.json',dict(cards=cards,decks=decks))
urls=Counter(re.findall(r'https://steamusercontent[^" ]+/([0-9A-F]{40})/',json.dumps(s)));guids=Counter(o.get('GUID') for o in objs)
report=dict(sha256=hashlib.sha256(source.read_bytes()).hexdigest(),objects=len(objs),types=Counter(o['Name'] for o in objs),repeatedGUIDs=sum(v>1 for v in guids.values()),ugc=len(urls),usedMissing=sorted(missing),decks={k:len(v) for k,v in decks.items()},cards=len(cards),people=len(people),assets=len(assets),pages=len(refs),tiles=len(tiles))
write(out/'inventory.json',dict(summary=report,objects=[dict(guid=o.get('GUID'),name=o['Nickname'],kind=o['Name'],lua=len(o.get('LuaScript','')),card=o.get('CardID')) for o in objs],ugc=urls));print(report)
