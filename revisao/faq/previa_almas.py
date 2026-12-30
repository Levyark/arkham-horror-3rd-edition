"""Diagnóstico local das prévias de Almas Perdidas. Requer Lua 5.4 e os saves auditados."""
import hashlib
import json
from pathlib import Path
import re
import subprocess

DOC = Path(__file__).resolve().parent
PASTA = DOC.parents[2] / 'Arkham'
SAVES = {
    'pt13': ('Release/Release 1.3 Experimental (Versão 5).json',
             '513b982fd0426d1bb23897bcae3d0d5451896e3be89d9b9c3915cffa1eb3ce38'),
    'en20': ('EN_Release/EN Fan Update 2.0 (Experimental).json',
             '870ef57a86e423a6f92405d05378c698a469e3cea6fdbf568af5671ce6361ebc'),
}


def simular(ed, dados):
    nome, hash_save = SAVES[ed]
    raw = (PASTA / nome).read_bytes()
    if hashlib.sha256(raw).hexdigest() != hash_save:
        raise ValueError(f'Versão não revisada: {nome}')
    save = json.loads(raw.decode('utf-8-sig'))
    lua = save['LuaScript'].replace('\r\n', '\n')
    # Somente as duas funções de seleção de imagem e a tabela de URLs.
    # Não inicializa o mod, executa o Global completo ou acessa a rede.
    linhas = ['vui_viz_state = {}',
              'function is_valid(o) return true end',
              'function detect_viz_loc_and_kind(o) return "", "" end',
              'function vui_apply_viz_for_player(col) end',
              re.search(r'^VUI_DIRECT_VIZ_URLS = \{.*?^\}', lua, re.M | re.S)[0]]
    for fn in ['parse_viz_ui_sprite', 'show_neighborhood_preview']:
        linhas.append(re.search(r'^function '+fn+r'\(.*?^end\b', lua, re.M | re.S)[0])
    idioma = ed[:2]
    for origem, local in dados['baralhos'].items():
        deck = save['ObjectStates'][local['objeto']]['ContainedObjects'][local['pilha']]
        for numero, f in dados['faces'].items():
            cid, pos = f[origem][idioma]
            carta = deck['ContainedObjects'][pos]
            url = carta['CustomDeck'][str(cid // 100)]['FaceURL']
            if carta['CardID'] != cid or url.rstrip('/').split('/')[-1] != f[ed]:
                raise ValueError((ed, origem, cid))
            linhas.append('do local c = {}')
            linhas.append('c.getGMNotes = function() return '+json.dumps(carta['GMNotes'])+' end')
            linhas.append('c.getData = function() return {CardID=%d, CustomDeck={[%d]={FaceURL=%s, NumWidth=1, NumHeight=1}}} end'
                          % (cid, cid // 100, json.dumps(url)))
            linhas.append('c.hasTag = function() return false end')
            linhas.append('assert(show_neighborhood_preview("Blue",c))')
            linhas.append(f'print("{origem}",{numero},{cid},vui_viz_state.Blue.img_url) end')
    saida = subprocess.run(['lua', '-'], input='\n'.join(linhas), capture_output=True,
                           encoding='utf8', check=True).stdout.splitlines()
    if len(saida) != 8:
        raise ValueError(saida)
    for linha in saida:
        origem, numero, cid, url = linha.split('\t')
        obtido = url.rstrip('/').split('/')[-1]
        esperado = dados['faces'][numero][ed]
        yield ed, origem, numero, cid, esperado, obtido


if __name__ == '__main__':
    dados = json.loads((DOC / 'almas.json').read_text(encoding='utf8'))
    casos = [r for ed in SAVES for r in simular(ed, dados)]
    falhas = [r for r in casos if r[-2] != r[-1]]
    for ed, origem, numero, cid, esperado, obtido in falhas:
        print(ed, origem, numero, cid, 'esperado', esperado[:8], 'obtido', obtido[:8])
    print(f'{len(falhas)} divergências em {len(casos)} prévias')
    raise SystemExit(int(bool(falhas)))
