"""Exportação local para Lua. Nunca lê nem modifica o estado de uma partida."""
from pathlib import Path
import re

from biblioteca import DIR, read
from preparo import plan


def lua(value):
    if isinstance(value, str):
        def quote(m):
            c = m[0]
            return '\\'+c if c in '"\\' else '\\%03d' % ord(c)
        return '"' + re.sub(r'["\\\x00-\x1f\x7f]', quote, value) + '"'
    if isinstance(value, bool):
        return 'true' if value else 'false'
    if isinstance(value, int):
        return str(value)
    if isinstance(value, list):
        return '{'+','.join(map(lua, value))+'}'
    if isinstance(value, dict):
        return '{'+','.join('['+lua(k)+']='+lua(v) for k,v in value.items() if v is not None)+'}'
    raise TypeError(type(value))


def section(s):
    result = dict(indice=s['index'],rotulo=s['label'],habilidades=[x['name'] for x in s['skills']],
                  revisado=s.get('reviewed',False),programa=s.get('ops'),plano=s.get('plan'))
    if s.get('mentionsSanford'):
        result['menciona_sanford'] = True
    if s['mode'] in ('perdição no espaço','terror na vizinhança'):
        label = s['label']
        match = re.fullmatch(r'(\d+)(?:–(\d+)|\+)?', label)
        if not match:
            raise ValueError(label)
        result['minimo'] = int(match[1])
        if not label.endswith('+'):
            result['maximo'] = int(match[2] or match[1])
    return result


def extract(book):
    scenarios, cards, archive = {}, {}, {}
    areas = {area['name']:area['spaces'] for area in book['areas'].values()}
    locations = {spot:name for name,spots in areas.items() for spot in spots}
    if len(locations)!=sum(map(len,areas.values())):
        raise ValueError('Nome de espaço ambíguo')
    keys = {k:s['lua'] for k,s in book['scenarios'].items()}
    if len(set(keys.values())) != len(keys):
        raise ValueError('Chaves de cenário ambíguas')
    for k,s in book['scenarios'].items():
        scenarios[keys[k]] = dict(nome=s['name'],inicio=s['space'],regra=s['rule'],codice=s['codex'],
                                  acerto=s['setup']['reckoning_text'],id=s['tts'],preparo=plan(s),
                                  mapa_inicial=[n['node_name'] for n in s['board']['map_nodes']])
    for k,c in book['cards'].items():
        n = int(k)
        entry = dict(id=n,nome=c['name'],tipo=c['kind'],cenario=keys.get(c.get('scenario')),
                     aviso=c.get('warning'),lado_inicial=c.get('initialSide'))
        if 'number' in c:
            archive[c['number']] = n
            if 'attachment' in c:
                a=c['attachment']
                entry['anexo']=dict(bairro=a['zone'],habilidade=a['skill'],modificador=a['modifier'])
            entry.update(numero=c['number'],referencias=[dict(lado=x['side'],alvo=x['target'])
                         for x in c['citations']])
        if 'event' in c:
            entry['perdicao'] = [dict(espaco=spot,quantidade=num) for spot,num in c['event']['doom']]
        if 'ops' in c:
            entry['programa'] = c['ops']
        if c['sections']:
            entry.update(modo=c['sections'][0]['mode'],trechos=[section(s) for s in c['sections']])
        if c['sides']['Face']['source'] == 'errata':
            entry['errata'] = c['sides']['Face']['text']
        cards[n] = entry
    return dict(versao=3,origem=book['sha256'],cenarios=scenarios,cartas=cards,arquivo=archive,
                vizinhancas=areas,locais=locations)


def export(book):
    template = Path(__file__).with_suffix('.lua').read_text('utf8')
    template = template.replace('-- ACERTOS',Path(__file__).with_name('acertos.lua').read_text('utf8'))
    template = template.replace('-- BANQUETE',Path(__file__).with_name('banquete.lua').read_text('utf8'))
    template = template.replace('-- VEU',Path(__file__).with_name('veu.lua').read_text('utf8'))
    template = template.replace('-- ECOS',Path(__file__).with_name('ecos.lua').read_text('utf8'))
    values = extract(book)
    rows = []
    for key,val in values.items():
        if isinstance(val,dict):
            rows.append(key+'={\n'+''.join('['+lua(k)+']='+lua(v)+',\n' for k,v in val.items())+'}')
        else:
            rows.append(key+'='+lua(val))
    mark = '{} -- DADOS'
    assert template.count(mark)==1
    output = DIR/'tabletop.lua'
    tmp = output.with_suffix('.lua.tmp')
    tmp.write_text(template.replace(mark,'{\n'+',\n'.join(rows)+'\n}'),encoding='utf8')
    tmp.replace(output)


if __name__=='__main__':
    export(read(DIR/'biblioteca.json'))
