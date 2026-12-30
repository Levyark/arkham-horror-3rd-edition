"""Exportação local para Lua. Nunca lê nem modifica o estado de uma partida."""
from pathlib import Path
import re

from biblioteca import DIR, OUT, read
from preparo import plan
from encontros_spec import compact_for_lua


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


def extract(book, encounters=None, orchestrator=None):
    if encounters is None:
        encounters = _encounters_source(book)
    if orchestrator is None:
        orchestrator = _orchestrator_source(book)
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
    return dict(versao=11,origem=book['sha256'],cenarios=scenarios,cartas=cards,arquivo=archive,
                vizinhancas=areas,locais=locations,
                codice_regras=book['codex']['regras'],
                codice_grafos=book['codex']['grafos'],
                codice_externos=book['codex']['externos'],
                habilidades_resumo=book['abilities']['resumo'],
                habilidades_cartas=book['abilities']['cartas'],
                habilidades_lista=book['abilities']['habilidades'],
                habilidades_janelas=book['abilities']['por_janela'],
                mundo_resumo=book['world']['resumo'],
                mundo_monstros=book['world']['monstros'],
                mundo_condicoes=book['world']['condicoes'],
                mundo_manchetes=book['world']['manchetes'],
                encontros_resumo=encounters['resumo'],
                encontros_mapa=encounters['mapa_baralhos'],
                orquestrador_resumo=orchestrator['resumo'],
                orq_projecao_acervo_versao=orchestrator.get('projecao_acervo_versao', 0),
                orq_projecao_manipulacao_versao=orchestrator.get('projecao_manipulacao_versao', 0),
                orquestrador_fases=orchestrator['fases'],
                orquestrador_modos=orchestrator['modos'],
                orquestrador_grafos=orchestrator['grafos_cenarios'],
                orq_cartas_vitais=orchestrator['cartas_vitais'],
                orq_investigadores_stats=orchestrator['investigadores_stats'],
                orq_cartas_ativaveis=orchestrator['cartas_ativaveis'],
                orq_codice_por_tts=orchestrator['codice_por_tts'],
                orq_passivos_globais=orchestrator['passivos_globais'],
                orq_catalogo_operacoes=orchestrator['catalogo_operacoes'],
                orq_eventos_janelas=orchestrator['eventos_janelas'],
                orq_pool_condicoes=orchestrator['pool_condicoes'],
                orq_mapas_canonicos=orchestrator['mapas_canonicos'])


def _encounters_source(book):
    return book.get('encounters') or read(DIR/'encontros.json')


def _orchestrator_source(book):
    return book.get('orchestrator') or read(DIR/'orquestrador.json')


def _build_chunked_loader(base_field, prefix, mapping, chunk_size=40):
    def sort_key(kv):
        k = kv[0]
        if isinstance(k, int):
            return (0, k, '')
        s = str(k)
        return (0, int(s), s) if s.isdigit() else (1, 0, s)
    items = sorted(mapping.items(), key=sort_key)
    chunks = [items[i:i + chunk_size] for i in range(0, len(items), chunk_size)]
    lines = []
    for ci, chunk in enumerate(chunks, 1):
        lines.append(f'local function _{prefix}_lote_{ci}(t)')
        for k, v in chunk:
            lines.append(f'    t[{lua(k)}]={lua(v)}')
        lines.append('end')
    lines.append(f'local function _carregar_{prefix}()')
    lines.append('    local t={}')
    for ci in range(1, len(chunks) + 1):
        lines.append(f'    _{prefix}_lote_{ci}(t)')
    lines.append('    return t')
    lines.append('end')
    lines.append(f'base.{base_field} = _carregar_{prefix}()')
    return '\n'.join(lines)


def _build_encounters_loader(compact_cards, chunk_size=40):
    return _build_chunked_loader('encontros_cartas', 'enc', compact_cards, chunk_size)


CHUNKED_FIELDS = [
    ('cartas', 'crt'),
    ('codice_regras', 'cod'),
    ('habilidades_cartas', 'habc'),
    ('habilidades_lista', 'habl'),
    ('mundo_monstros', 'mon'),
    ('orq_cartas_vitais', 'ovit'),
    ('orq_investigadores_stats', 'oinv'),
    ('orq_cartas_ativaveis', 'oatv'),
    ('orq_codice_por_tts', 'ocod'),
    ('orq_passivos_globais', 'opas'),
    ('orq_catalogo_operacoes', 'ocop'),
]


def export(book):
    template = Path(__file__).with_suffix('.lua').read_text('utf8')
    encounters = _encounters_source(book)
    orchestrator = _orchestrator_source(book)
    values = extract(book, encounters, orchestrator)
    loader_parts = []
    for field, prefix in CHUNKED_FIELDS:
        data_map = values.pop(field)
        loader_parts.append(_build_chunked_loader(field, prefix, data_map, 40))
    loader_parts.append(_build_encounters_loader(compact_for_lua(encounters), 40))
    loader_code = '\n'.join(loader_parts)
    assert template.count('-- ENCONTROS_DADOS') == 1
    template = template.replace('-- ENCONTROS_DADOS', loader_code)
    for marker,fname in [
        ('-- ACERTOS','acertos.lua'),
        ('-- BANQUETE','banquete.lua'),
        ('-- VEU','veu.lua'),
        ('-- ECOS','ecos.lua'),
        ('-- CODICE_GLOBAL','codice_global.lua'),
        ('-- TIROS','tiros.lua'),
        ('-- TSATHOGGUA','tsathoggua.lua'),
        ('-- TIRANOS','tiranos.lua'),
        ('-- LANTERNA','lanterna.lua'),
        ('-- ITHAQUA','ithaqua.lua'),
        ('-- SONHOS','sonhos.lua'),
        ('-- OBRIGADOS','obrigados.lua'),
        ('-- LAMENTO','lamento.lua'),
        ('-- CHAVE','chave.lua'),
        ('-- HABILIDADES','habilidades.lua'),
        ('-- MUNDO','mundo.lua'),
        ('-- ENCONTROS','encontros.lua'),
        ('-- ORQUESTRADOR','orquestrador.lua'),
    ]:
        template = template.replace(marker,Path(__file__).with_name(fname).read_text('utf8'))
    rows = []
    for key,val in values.items():
        if isinstance(val,dict):
            rows.append(key+'={\n'+''.join('['+lua(k)+']='+lua(v)+',\n' for k,v in val.items())+'}')
        else:
            rows.append(key+'='+lua(val))
    mark = '{} -- DADOS'
    assert template.count(mark)==1
    output = OUT/'tabletop.lua'
    tmp = output.with_suffix('.lua.tmp')
    tmp.write_text(template.replace(mark,'{\n'+',\n'.join(rows)+'\n}'),encoding='utf8')
    tmp.replace(output)


if __name__=='__main__':
    export(read(DIR/'biblioteca.json'))
