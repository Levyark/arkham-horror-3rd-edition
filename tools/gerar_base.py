"""Gera a base de regras em uma pasta separada, compara com a que está em uso e só troca se pedirem.

    python tools/gerar_base.py                    gera em private/base-nova e compara
    python tools/gerar_base.py --trocar           gera, compara e põe a base nova em uso
    python tools/gerar_base.py --restaurar PASTA  volta para uma versão guardada

Nenhum arquivo gerado deve ser editado à mão. Corrija a fonte e gere de novo.
"""
import argparse
from datetime import datetime
import hashlib
import json
import os
from pathlib import Path
import shutil
import sqlite3
import subprocess
import sys

TOOLS = Path(__file__).resolve().parent
PROJECT = TOOLS.parent
PRIVATE = PROJECT/'private'
LIBRARY = PRIVATE/'biblioteca'
MANIFEST = 'manifesto.json'
# Nome na pasta de saída e lugar em uso.
GENERATED = {name:LIBRARY/name for name in (
    'origens.json','programas.json','codice.json','habilidades.json','mundo.json','encontros.json',
    'orquestrador.json','biblioteca.json','dados.js','index.html','tabletop.lua','arkham.sqlite')}
GENERATED['manchetes.json'] = PRIVATE/'manchetes.json'
# Módulos Python entram sozinhos, pelos imports de compilar.py.
SOURCES = [TOOLS/'consulta.html', TOOLS/'exportar_regras.mjs', PROJECT/'REGRAS_BOT.md',
           PROJECT/'server/faixas.json', LIBRARY/'revisoes.json', LIBRARY/'trocas_imagem.json',
           *(PRIVATE/name for name in ('catalog.json','erratas.json','rules.json','game.json')),
           *(p for p in sorted(TOOLS.glob('*.lua')) if not p.name.startswith('test_'))]


def digest(path):
    data = Path(path).read_bytes()
    if Path(path).suffix!='.sqlite':
        # O Git pode trocar as quebras de linha sem mudar o conteúdo.
        data = data.replace(b'\r\n',b'\n')
    return hashlib.sha256(data).hexdigest()


def build(out):
    """Executa toda a sequência em out. Só completa os caches de leitura que faltarem."""
    out.mkdir(parents=True,exist_ok=True)
    for name in [*GENERATED,MANIFEST,'compilando.sqlite']:
        (out/name).unlink(missing_ok=True)
    env = dict(os.environ,AH_BASE_SAIDA=str(out),PYTHONUTF8='1')
    def run(*command):
        subprocess.run([str(x) for x in command],cwd=PROJECT,env=env,check=True)
    run(sys.executable,TOOLS/'biblioteca.py')
    keys = json.loads((out/'origens.json').read_text('utf8'))['faces']
    for folder,script in [('simbolos','simbolos.py'),('tesseract','segunda_leitura.py')]:
        if any(not (LIBRARY/folder/(k+'.json')).exists() for k in keys):
            run(sys.executable,TOOLS/script)
    run('node',TOOLS/'exportar_regras.mjs',out/'programas.json')
    run(sys.executable,TOOLS/'gerar_base.py','--compilar',out)


def compile_and_sign(out):
    """Processo próprio: o destino é lido na importação de biblioteca.py."""
    sys.path.insert(0,str(TOOLS))
    import compilar
    from biblioteca import ACERVO, SOURCE
    compilar.compile_library()
    modules = {Path(m.__file__).resolve() for m in list(sys.modules.values()) if getattr(m,'__file__',None)}
    sources = sorted({p for p in modules if p.parent==TOOLS}|set(SOURCES)|{TOOLS/'gerar_base.py'})
    manifest = dict(
        aviso='Gerado por tools/gerar_base.py. Não edite à mão nenhum dos arquivos listados em gerados.',
        gerados={p.relative_to(PROJECT).as_posix():digest(out/name) for name,p in GENERATED.items()},
        fontes={p.relative_to(PROJECT).as_posix():digest(p) for p in sources},
        externas={'save de origem':digest(SOURCE),'acervo':digest(ACERVO/'database/arkham.db'),
                  'leituras das imagens':hashlib.sha256(''.join(
                      digest(LIBRARY/folder/(k+'.json')) for k in json.loads((out/'origens.json').read_text('utf8'))['faces']
                      for folder in ('ocr','tesseract','simbolos')).encode()).hexdigest()})
    (out/MANIFEST).write_text(json.dumps(manifest,ensure_ascii=False,indent=1),encoding='utf8')


def differences(old,new,path=''):
    if isinstance(old,dict) and isinstance(new,dict):
        for k in [*old,*(k for k in new if k not in old)]:
            where = f'{path}/{k}'
            if k not in new:
                yield where,'saiu',old[k],None
            elif k not in old:
                yield where,'entrou',None,new[k]
            else:
                yield from differences(old[k],new[k],where)
    elif isinstance(old,list) and isinstance(new,list) and len(old)==len(new):
        for i,(a,b) in enumerate(zip(old,new)):
            yield from differences(a,b,f'{path}/{i}')
    # 1 e 1.0 são o mesmo número para o JavaScript e para o Lua.
    elif old!=new or isinstance(old,bool)!=isinstance(new,bool):
        yield path,'mudou',old,new


def keyed(data):
    """Listas com identificador viram dicionários, para um registro novo não deslocar os outros."""
    if isinstance(data,dict):
        return {k:keyed(v) for k,v in data.items()}
    if isinstance(data,list) and data and all(isinstance(x,dict) for x in data):
        for fields in (('id',),('path',),('tts','spot')):
            keys = [' '.join(str(x.get(f)) for f in fields) for x in data]
            if all(f in x for x in data for f in fields) and len(set(keys))==len(keys):
                return {k:keyed(x) for k,x in zip(keys,data)}
    return data


def tables(path):
    db = sqlite3.connect(Path(path).as_uri()+'?mode=ro',uri=True)
    try:
        result = {}
        for name,sql in db.execute("SELECT name,sql FROM sqlite_master WHERE type='table'").fetchall():
            # As tabelas internas da busca repetem as mesmas linhas em outro formato.
            if name.startswith('sqlite_') or name.startswith(('search_','knowledge_search_')):
                continue
            info = db.execute(f'PRAGMA table_info("{name}")').fetchall()
            pk = [c[1] for c in info if c[5]] if 'VIRTUAL' not in sql else []
            rows,seen = {},{}
            for row in db.execute(f'SELECT * FROM "{name}"'):
                record = dict(zip([c[1] for c in info],row))
                key = ' '.join(str(record[c]) for c in pk) if pk else ' '.join(str(v)[:60] for v in row[:3])
                seen[key] = seen.get(key,0)+1
                if seen[key]>1:
                    key += f' ({seen[key]})'
                rows[key] = record
            result[name] = rows
        return result
    finally:
        db.close()


def load(path):
    if path.suffix=='.sqlite':
        return tables(path)
    text = path.read_text('utf-8-sig')
    if path.suffix=='.json':
        return keyed(json.loads(text))
    if path.name=='dados.js':
        return keyed(json.loads(text[text.index('{'):].rstrip().rstrip(';')))
    return {line.split('=',1)[0].strip()+f' (linha {i})' if path.suffix=='.lua' and ']=' in line else str(i):line
            for i,line in enumerate(text.splitlines(),1)}


def compare(out):
    report = {}
    for name,current in GENERATED.items():
        old = load(current) if current.exists() else {}
        rows = [dict(onde=p,tipo=t,antes=a,depois=b) for p,t,a,b in differences(old,load(out/name))]
        report[name] = rows
        kinds = {t:sum(r['tipo']==t for r in rows) for t in ('mudou','entrou','saiu')}
        print(f'{name:20}',' · '.join(f'{n} {t}' for t,n in kinds.items() if n) or 'igual')
    (out/'comparacao.json').write_text(json.dumps(report,ensure_ascii=False,indent=1),encoding='utf8')
    print('Lista completa em',out/'comparacao.json')


def install(folder):
    """Guarda a versão em uso e copia a de folder. O manifesto vai por último."""
    missing = [n for n in GENERATED if not (folder/n).exists()]
    if missing:
        raise SystemExit(f'Versão incompleta em {folder}: faltam {missing}')
    backup = PRIVATE/('base-anterior-'+datetime.now().strftime('%Y-%m-%d-%H%M%S'))
    backup.mkdir()
    places = {**GENERATED,MANIFEST:LIBRARY/MANIFEST}
    for name,place in places.items():
        if place.exists():
            shutil.copy2(place,backup/name)
            assert digest(place)==digest(backup/name),name
    for name,place in places.items():
        if (folder/name).exists():
            temp = place.with_name(place.name+'.trocando')
            shutil.copy2(folder/name,temp)
            temp.replace(place)
        else:
            # Versões anteriores a este comando não têm manifesto.
            place.unlink(missing_ok=True)
    print('Base trocada. Para desfazer:')
    print(f'  python tools/gerar_base.py --restaurar "{backup.relative_to(PROJECT).as_posix()}"')


def main():
    sys.stdout.reconfigure(encoding='utf8')
    parser = argparse.ArgumentParser(description=__doc__,formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--saida',type=Path,default=PRIVATE/'base-nova')
    parser.add_argument('--trocar',action='store_true')
    parser.add_argument('--restaurar',type=Path)
    parser.add_argument('--compilar',type=Path,help=argparse.SUPPRESS)
    args = parser.parse_args()
    if args.compilar:
        return compile_and_sign(args.compilar)
    if args.restaurar:
        return install(args.restaurar.resolve())
    out = args.saida.resolve()
    if out in (LIBRARY,PRIVATE):
        raise SystemExit('A pasta de saída não pode ser a da base em uso.')
    build(out)
    # A segunda geração prova que o resultado só depende das fontes.
    again = out.with_name(out.name+'-conferencia')
    build(again)
    changed = [n for n in [*GENERATED,MANIFEST] if (out/n).read_bytes()!=(again/n).read_bytes()]
    if changed:
        raise SystemExit(f'As duas gerações diferem em {changed}. Nada foi trocado.')
    print('Duas gerações iguais, byte a byte.')
    shutil.rmtree(again)
    compare(out)
    if args.trocar:
        install(out)
    else:
        print('A base em uso não mudou. Use --trocar para substituí-la.')


if __name__=='__main__':
    main()
