"""Monta somente o índice privado da revisão. Não executa Lua nem grava na base."""
import argparse
import csv
import hashlib
import json
import re
import sqlite3
from collections import Counter, defaultdict
from contextlib import closing
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOC = ROOT / 'revisao/faq'
OUT = ROOT / 'private/revisao/ahb-i18n.json'
SAVES = {
    'pt13': 'Release/Release 1.3 Experimental (Versão 5).json',
    'en20': 'EN_Release/EN Fan Update 2.0 (Experimental).json',
}
RENUM = {590904: 993500, 712800: 993600, 706400: 993700}


def exigir(ok, aviso):
    if not ok:
        raise ValueError(aviso)


def tabela(nome, chave):
    with (DOC / (nome + '.tsv')).open(encoding='utf8', newline='') as f:
        dados = {}
        for r in csv.DictReader(f, delimiter='\t'):
            k = r.pop(chave)
            exigir(k and k not in dados and None not in r and None not in r.values(),
                   f'{nome}: chave repetida ou linha inválida em {k}')
            dados[k] = r
        return dados


def revisar():
    meta = json.loads((DOC / 'fontes.json').read_text(encoding='utf8'))
    for fonte in meta['fontes'].values():
        pdf = (ROOT / fonte['arquivo']).read_bytes()
        exigir(hashlib.sha256(pdf).hexdigest() == fonte['sha256'], fonte['id'])
    regras = tabela('regras', 'id')
    termos = tabela('termos', 'id')
    for k, r in {**termos, **regras}.items():
        exigir(r['en'] and r['pt-BR'], k)
    for k, r in regras.items():
        refs = {}
        for lang, col in [('en', 'ref_en'), ('pt-BR', 'ref_pt')]:
            ref = r.pop(col)
            if not ref and lang == 'pt-BR':
                continue
            pagina, secao = ref.split(':', 1)
            fonte = meta['fontes'][lang]
            exigir(0 < int(pagina) <= fonte['paginas'] and secao and r['criterio'], k)
            refs[lang] = dict(fonte=fonte['id'], pagina=int(pagina), secao=secao)
        r['referencias'] = refs
        r['somente_faq_en'] = len(refs) == 1
    lotes = tabela('lotes', 'lote')
    exigir(list(lotes) == [f'{i:02}' for i in range(1, 65)], 'lotes 01–64')
    linhas = (ROOT / 'PROGRESS.md').read_text(encoding='utf8').splitlines()
    blocos = {}
    for n, linha in enumerate(linhas):
        m = re.match(r'^## .* · Revisão da base e do cérebro · Lote (\d+)\b', linha)
        if m and m[1] in lotes:
            exigir(m[1] not in blocos, linha)
            fim = next((i for i in range(n+1, len(linhas)) if linhas[i].startswith('## ')), len(linhas))
            blocos[m[1]] = linhas[n:fim]
    for num, r in lotes.items():
        texto = blocos[num]
        r['titulo'] = texto[0]
        r['linhas_relativas'] = [i for i, s in enumerate(texto) if r['ancora'].casefold() in s.casefold()]
        r['citava_faq_en'] = any('ahb_faq_9-18-20-good.pdf' in s for s in texto)
        r['regras'] = [] if r['regras'] == '-' else r['regras'].split()
        exigir(r['vinculo'] in ('direto', 'controle', 'sem') and r['analise'] and
               (r['vinculo'] == 'sem') == (not r['regras']) and
               set(r['regras']) <= regras.keys() and r['linhas_relativas'], num)
    return dict(**meta, regras=regras, termos=termos, lotes=lotes), blocos


def objetos(o):
    if isinstance(o, dict):
        if 'CardID' in o:
            yield o
        for v in o.values():
            yield from objetos(v)
    elif isinstance(o, list):
        for v in o:
            yield from objetos(v)


def ler_mapa(lua, nome, chave):
    trecho = lua.split(nome + ' = {\n', 1)[1].split('\n}', 1)[0]
    mapa = {}
    for linha in trecho.splitlines():
        m = re.fullmatch(r'\s*\[' + chave + r'\]\s*=\s*(\d+),?\s*', linha)
        exigir(m and m[1] not in mapa, linha)
        mapa[m[1]] = int(m[2])
    return mapa


def conferir_cache(cache, hashes):
    arquivos = {p.stem[-40:].upper(): p for p in cache.iterdir()
                if p.is_file() and p.stem[-40:].upper() in hashes}
    exigir(arquivos.keys() == hashes, f'Imagens ausentes: {hashes - arquivos.keys()}')
    for chave, caminho in arquivos.items():
        # A URL do TTS identifica a imagem pelo SHA-1 dos bytes originais.
        exigir(hashlib.sha1(caminho.read_bytes()).hexdigest().upper() == chave,
               f'Imagem alterada: {chave}')


def conferir_almas(saves, db, converter, cache=None):
    """Identidade impressa e ocorrência física são chaves distintas."""
    dados = json.loads((DOC / 'almas.json').read_text(encoding='utf8'))
    faces = dados['faces']
    hashes = {dados['verso']} | {f[ed] for f in faces.values() for ed in SAVES}
    exigir(set(faces) == {'8', '9', '10', '11'} and len(hashes) == 9, 'Faces de Almas Perdidas')
    if cache is not None:
        conferir_cache(cache, hashes)
    resultado = {}
    por_face = {}
    vistos = set()
    for nome, local in dados['baralhos'].items():
        for numero, f in faces.items():
            pt, pos_pt = f[nome]['pt']
            en, pos_en = f[nome]['en']
            for ed, cid, pos, idioma in [('pt13', pt, pos_pt, 'pt'), ('en20', en, pos_en, 'en')]:
                chave = (ed, nome, pos)
                exigir(chave not in vistos, f'Posição repetida {chave}')
                vistos.add(chave)
                caixa = saves[ed]['ObjectStates'][local['objeto']]
                deck = caixa['ContainedObjects'][local['pilha']]
                o = deck['ContainedObjects'][pos]
                exigir(deck['GUID'] == local['guid'] and deck['DeckIDs'][pos] == o['CardID'] == cid
                       and o['GUID'] == f['guid_' + idioma] and cid % 100 == 0, f'Identidade {chave}')
                for origem in (deck, o):
                    img = origem['CustomDeck'][str(cid // 100)]
                    exigir(img['NumHeight'] == img['NumWidth'] == 1
                           and img['FaceURL'].rstrip('/').endswith('/' + f[ed])
                           and img['BackURL'].rstrip('/').endswith('/' + dados['verso']),
                           f'Imagem {chave}')
            path = f"{local['objeto_pt11']}/ContainedObjects/{local['pilha']}/ContainedObjects/{pos_pt}"
            exigir(db.execute('SELECT 1 FROM instances WHERE path=? AND tts=? AND guid=?',
                              (path, pt, f['guid_pt'])).fetchone(), path)
            lados = dict(db.execute('SELECT side,image FROM sides WHERE tts=?', (pt,)))
            exigir(lados == {'Face': f['pt13']+'-1-1-0', 'Back': dados['verso']+'-1-1-0'},
                   f'Imagens do catálogo {pt}')
            secoes = db.execute('SELECT position,data FROM encounter_sections WHERE tts=? ORDER BY position',
                                (pt,)).fetchall()
            exigir(len(secoes) == 3 and por_face.setdefault(numero, secoes) == secoes,
                   f'Seções diferentes para a face {numero}')
            alvo_lua = converter(en, f['guid_en'])
            exigir(alvo_lua == faces[numero]['caixa']['pt'][0], f'Conversão do Lua mudou em {en}')
            registro = resultado.setdefault(pt, dict(face=f'ahb3.lost_souls.{numero}', ocorrencias=[]))
            exigir(registro['face'] == f'ahb3.lost_souls.{numero}', f'Face ambígua {pt}')
            registro['ocorrencias'].append(dict(origem=nome, en20=en, guid_en=f['guid_en'],
                                                 pos_en=pos_en, pt13=pt, pos_pt=pos_pt,
                                                 conversao_lua=alvo_lua))
    exigir(len(vistos) == 16 and len(resultado) == 6, 'Cobertura incompleta de Almas Perdidas')
    return resultado


def montar(pasta, cache=None):
    base, blocos = revisar()
    saves = {}
    base['saves'] = {}
    for ed, nome in SAVES.items():
        dados = (pasta / nome).read_bytes()
        saves[ed] = json.loads(dados.decode('utf-8-sig'))
        base['saves'][ed] = dict(nome=nome, sha256=hashlib.sha256(dados).hexdigest())
    lua = saves['en20']['LuaScript'].replace('\r\n', '\n')
    geral = ler_mapa(lua, 'EN_CIDS', r'(\d+)')
    especial = ler_mapa(lua, 'EN_CID_GUID', r'"([a-f0-9]{6}\d+)"')
    def converter(c, g):
        return especial.get(g + str(c), geral.get(str(c), c))
    # Mesmo despacho de EN_cid. Não inverta EN_CIDS, a relação é muitos para muitos.
    ids = defaultdict(set)
    rev = defaultdict(set)
    nomes = defaultdict(set)
    pt = Counter(o['CardID'] for o in objetos(saves['pt13']))
    en = Counter()
    for o in objetos(saves['en20']):
        c, g = o['CardID'], o['GUID']
        destino = converter(c, g)
        en[destino] += 1
        rev[c].add(destino)
        ids[destino].add((c, g))
        if o.get('Nickname', '').strip():
            nomes[destino].add(o['Nickname'].strip())
    exigir(en-pt == {560800: 1, 560900: 1} and pt-en == {569600: 1, 569700: 1},
           'Diferenças entre saves mudaram. Revisar Almas Perdidas antes de exportar.')
    path = ROOT / 'private/biblioteca/arkham.sqlite'
    with closing(sqlite3.connect(path.as_uri() + '?mode=ro', uri=True)) as db:
        rows = db.execute('SELECT tts,title,kind,deck FROM cards ORDER BY tts').fetchall()
        almas = conferir_almas(saves, db, converter, cache)
    conciliado = en.copy()
    for pt_id, face in almas.items():
        for caso in face['ocorrencias']:
            conciliado[caso['conversao_lua']] -= 1
            conciliado[pt_id] += 1
    exigir(conciliado == pt, 'Contagem por origem diverge do catálogo')
    exigir(len(rows) == len(pt) == 1352 and {RENUM.get(k, k) for k, *_ in rows} == set(pt),
           'Revisar IDs PT 1.1/1.3')
    pares = tabela('cartas', 'pt11')
    docs = {}
    for k, titulo, tipo, deck in rows:
        if deck == 'Personalizados':
            continue
        atual = RENUM.get(k, k)
        impresso = almas.get(atual)
        par = pares.pop(str(k), None)
        if par:
            orig = '\n'.join(blocos[par['lote']])
            exigir(not impresso and str(k) in orig and par['en'] and
                   any(c == int(par['en_save']) for c, _ in ids[atual]), f'Par {k}')
        docs[f'ahb3.pt11.{k}'] = {
            'pt11': k, 'pt13': atual, 'tipo_pt': tipo,
            'rotulos': {'pt-BR': titulo, 'en': 'Lost Souls' if impresso else par['en'] if par else None},
            'lote_rotulo': par['lote'] if par else None,
            'situacao': 'face_conferida' if impresso else 'par_documentado' if par else 'candidato',
            **({'identidade_impressa': impresso} if impresso else {}),
            'apelidos_en_nao_validados': sorted(nomes[atual]),
            'observacoes_en20': [dict(id=c, guid=g, id_ambiguo=len(rev[c]) > 1)
                                 for c, g in sorted(ids[atual])],
            'copias_pt13': pt[atual], 'copias_mapeadas_en20': en[atual],
            'copias_por_origem_en20': conciliado[atual],
        }
    exigir(not pares, str(pares))
    base['cartas'] = docs
    print('Cartas', dict(Counter(d['situacao'] for d in docs.values())))
    print('Lotes', dict(Counter(d['vinculo'] for d in base['lotes'].values())))
    print('FAQ EN prévia', [k for k, v in base['lotes'].items() if v['citava_faq_en']])
    print('Termos', len(base['termos']), 'Tópicos', len(base['regras']), 'Só na FAQ EN',
          sum(x['somente_faq_en'] for x in base['regras'].values()))
    print('CardIDs EN ambíguos', sum(len(v) > 1 for v in rev.values()))
    return base


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('--saves', type=Path, default=ROOT.parent / 'Arkham')
    cli.add_argument('--verificar', action='store_true')
    cli.add_argument('--cache', type=Path, help='Validar também os arquivos originais em Mods/Images')
    args = cli.parse_args()
    conteudo = (json.dumps(montar(args.saves, args.cache), ensure_ascii=False, sort_keys=True, indent=2) + '\n').encode()
    if args.verificar:
        exigir(OUT.read_bytes() == conteudo, 'Índice desatualizado')
    else:
        OUT.parent.mkdir(exist_ok=True, parents=True)
        tmp = OUT.with_suffix('.tmp')
        tmp.write_bytes(conteudo)
        tmp.replace(OUT)
    print(OUT.name, hashlib.sha256(conteudo).hexdigest())
