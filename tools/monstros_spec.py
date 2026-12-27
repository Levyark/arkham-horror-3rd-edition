"""Especificação declarativa canônica dos 92 monstros revisados.

Usa exclusivamente os textos visualmente revisados em sides['Face']['text'] e
sides['Back']['text'] (prevalecendo sobre campos legados de card['monster']).
Zero floats: apenas int, str, bool, list e dict.
"""
import re

# Habilidades e gatilhos especiais explícitos por CardID (conferidos na Face revisada).
def _hab(gatilho, tipo, aviso, *, opcional=False, **extra):
    row = dict(gatilho=gatilho, tipo=tipo, opcional=bool(opcional), aviso=aviso)
    row.update(extra)
    return row


SPECIAL_ABILITIES = {
    23700: [_hab('apos_ataque_monstro', 'desengajar_e_mover', 'Perseguidor Inconstante: após atacar, desengaja e move 1 espaço em direção ao investigador com menos dano.', passos=1, alvo='menos_dano')],
    23800: [_hab('apos_derrotar', 'recompensa_carta', 'Removedor de Cérebro (Recompensa): devolva à caixa e receba Cilindro Cerebral do Mi-Go (43300).', apenas_ataque=True, card_id=43300, destino_monstro='caixa')],
    23900: [_hab('apos_derrotar', 'sofrer_dano', 'Corben Bouchard: após derrotá-lo em ataque, sofra 1 dano.', apenas_ataque=True, quantidade=1)],
    24000: [_hab('apos_falhar_evadir', 'sofrer_horror', 'Rastejante: após falhar ao evadir, sofra 1 horror.', quantidade=1)],
    24200: [_hab('apos_ataque_monstro', 'alocar_dano_itens', 'Fungo Ávido: dano causado por este monstro deve ser atribuído a itens, se possível.')],
    24800: [_hab('apos_derrotar', 'sofrer_horror', 'Siobhan Riley: após derrotá-la em ataque, sofra 1 horror.', apenas_ataque=True, quantidade=1)],
    24900: [_hab('apos_ataque_monstro', 'descartar_concentracao', 'Massa Ondulante: após atacar, descarte 1 ficha de concentração.', quantidade=1)],
    91400: [_hab('apos_dano_monstro', 'sofrer_horror', 'Glutão Gigante: após causar dano atacando (mesmo se derrotar), sofra 1 horror.', apenas_ataque=True, quantidade=1)],
    91500: [_hab('ao_engajar', 'pagar_perdicao_derrotar', 'Assombro Cacofônico: após engajar, pode colocar 1 perdição no espaço instável para derrotá-lo.', opcional=True, espaco='espaco_instavel', quantidade=1)],
    91600: [_hab('ao_engajar', 'perdicao_ou_maldicao', 'Assombro Berrante: após engajar, coloque 2 perdições no seu espaço ou fique AMALDIÇOADO.', perdicao=2, condicao='Amaldiçoado')],
    91700: [
        _hab('ao_engajar', 'converter_em_aliado', 'Assombro Lamentador: após engajar, fique com esta carta como Aliado (Sanidade 2).', sanidade=2),
        _hab('ao_alocar_horror', 'remover_perdicao', 'Assombro Lamentador: após alocar 1+ horror a este aliado, remova 1 perdição do seu espaço.', quantidade=1, espaco='proprio'),
    ],
    91800: [_hab('ao_desengajar', 'receber_condicao', 'Guardião da Loja: após desengajar, fique AMALDIÇOADO.', condicao='Amaldiçoado')],
    91900: [_hab('ao_desengajar', 'colocar_perdicao', 'Profeta da Loja: após desengajar, coloque 2 perdições no espaço instável.', espaco='espaco_instavel', quantidade=2)],
    92000: [_hab('apos_ataque_monstro', 'condicao_ou_dano', 'Ameaça Corpulenta: após atacar, fique FATIGADO (se não puder, sofra +1 dano).', condicao='Fatigado', dano_alternativo=1)],
    92100: [
        _hab('apos_ataque_monstro', 'auto_dano', 'Espectro Destruidor: após atacar, sofre 1 dano.', quantidade=1),
        _hab('ao_exaurir', 'auto_dano', 'Espectro Destruidor: após ficar exausto, sofre 1 dano.', quantidade=1),
    ],
    92200: [_hab('apos_ataque_monstro', 'expulsar_para_instavel', 'Espectro da Confusão: após atacar, desengaje de todos, mova diretamente ao espaço instável e fique atrasado.', atrasado=True)],
    92300: [
        _hab('ao_engajar', 'converter_em_condicao', 'Espectro Dominador: após engajar, fique com esta carta como Condição.'),
        _hab('fim_turno', 'colocar_perdicao', 'Espectro Dominador: no fim do seu turno, coloque 1 perdição no seu espaço.', espaco='proprio', quantidade=1),
        _hab('acao_descartar', 'descartar_com_custo', 'Espectro Dominador (Ação): coloque 1 perdição no seu espaço e fique FATIGADO para descartar esta carta.', opcional=True, perdicao=1, condicao='Fatigado'),
    ],
    92400: [_hab('apos_ataque_monstro', 'condicao_ou_perdicao', 'Aparição Sanguínea: após atacar, fique FATIGADO (se não puder, coloque 1 perdição no seu espaço).', condicao='Fatigado', perdicao_alternativa=1)],
    92600: [_hab('ao_engajar', 'sofrer_horror', 'Canibal com Garras: após engajar, sofra 1 horror.', quantidade=1)],
    92700: [_hab('apos_ataque_monstro', 'desengajar_e_mover', 'Ferino Escavador: após atacar, desengaja de todos e move diretamente ao espaço instável.', destino='espaco_instavel', direto=True)],
    92800: [_hab('ao_desengajar', 'sofrer_horror', 'Sentinela do Crepúsculo: após desengajar, sofra 1 horror.', quantidade=1)],
    950100: [_hab('apos_derrotar', 'teste_maldicao', 'Sonâmbulo Maldito: após derrotar em ataque, teste Determinação; se falhar, fique AMALDIÇOADO.', apenas_ataque=True, proficiencia='Determinação', modificador=0, falha='Amaldiçoado')],
    950400: [_hab('apos_ataque_investigador', 'desengajar_salvo_concentracao', 'Declan Pearce: após sua ação de ataque, desengaja a menos que você gaste 1 concentração.', custo_manter='concentracao_1')],
    950600: [_hab('apos_derrotar', 'sofrer_horror', 'Sonhador Furioso: após derrotar em ataque, sofra 1 horror.', apenas_ataque=True, quantidade=1)],
    950700: [_hab('apos_ataque_monstro', 'mover_perdicao_para_cenario', 'Híbrido em Transe: após atacar, mova 1 perdição do espaço dele para a ficha do cenário.', quantidade=1)],
    951200: [_hab('apos_derrotar', 'recompensa_carta', 'Aprisionado no Gelo (Recompensa): após derrotar em ataque, receba 1 aliado.', apenas_ataque=True, tipo_carta='aliado')],
    951300: [_hab('apos_ataque_monstro', 'colocar_perdicao', 'Lorde Pálido: após atacar, coloque 1 perdição no espaço dele.', espaco='proprio', quantidade=1)],
    951400: [_hab('apos_ataque_monstro', 'ficar_atrasado', 'Capturador Vagante: após atacar, você fica atrasado.')],
    951500: [_hab('apos_ataque_monstro', 'arrastar_para_maior_perdicao', 'Carniceiro Mergulhante: após atacar, desengaja de outros e move você e o monstro diretamente ao espaço com maior perdição.')],
    951600: [_hab('ao_engajar', 'teste_engajar', 'Andarilho Aterrorizado: após engajar, teste Influência −1; se passar, derrota-o; se falhar, sofre 1 dano.', proficiencia='Influência', modificador=-1, sucesso='derrotar_monstro', falha='dano_1')],
    952000: [_hab('ao_desengajar', 'derrotar_monstro', 'Ruth Turner: após desengajar dela, ela é derrotada.')],
    952400: [_hab('apos_derrotar', 'recompensa_movimento', 'Byakhee Ágil (Recompensa): após derrotar em ataque, pode desengajar de todos e mover até 3 espaços.', opcional=True, apenas_ataque=True, espacos=3)],
    952600: [_hab('apos_evadir', 'bonus_evasao_espolio', 'Servo Lupino: ao evadir, pode gastar 1 espólio para somar +1 a 1 dado.', opcional=True, custo='espolio_1', bonus_dado=1)],
    952900: [_hab('apos_derrotar', 'recompensa_carta', 'Sumo Sacerdote (Recompensa): após derrotar em ataque, receba 1 feitiço.', apenas_ataque=True, tipo_carta='feitiço')],
    953200: [_hab('apos_ataque_monstro', 'dano_ou_perdicao', 'Os Mascarados: após atacar, sofra 2 danos a menos que coloque 1 perdição no seu espaço.', dano=2, perdicao_alternativa=1)],
    953400: [_hab('apos_derrotar', 'recompensa_carta', 'Ghoul Sacerdote (Recompensa): após derrotar em ataque, receba 1 item de curiosidade.', apenas_ataque=True, tipo_carta='item', traco='Curiosidade')],
    953500: [_hab('apos_concentrar', 'pagar_concentracao_derrotar', 'Herman Collins: após concentrar engajado com Herman, pode gastar 2 concentrações para derrotá-lo.', opcional=True, custo='concentracao_2')],
    953800: [_hab('apos_derrotar_outro_monstro', 'derrotar_monstro', 'Billy Cooper: se derrotar outro monstro engajado com Billy, ele também é derrotado.')],
    953900: [_hab('apos_derrotar', 'teste_derrota_mito', 'Alma Hill: após derrotá-la, teste Conhecimento; se falhar, pegue e resolva 2 fichas do mito.', proficiencia='Conhecimento', modificador=0, falha='mito_2')],
    954100: [_hab('apos_falhar_evadir', 'arrastar_para_instavel', 'Serviçal do Abismo: após falhar ao evadir, desengaja de outros e move você e este monstro 1 espaço em direção ao espaço instável.', passos=1)],
    954200: [_hab('passivo', 'penalidade_dados', 'Noitibó: você rola 1 dado a menos ao resolver testes.', delta=-1)],
    954400: [_hab('apos_ataque_monstro', 'maldicao_ou_espolio', 'Serva Corpulenta: após atacar, fique AMALDIÇOADO a menos que gaste 1 espólio.', condicao='Amaldiçoado', custo_evitar='espolio_1')],
    954600: [_hab('ao_desengajar', 'sofrer_horror', 'Executor da Loja: após desengajar, sofra 1 horror.', quantidade=1)],
    954800: [_hab('apos_evadir', 'mover_para_instavel', 'Ghoul Acólito: após evadir, move 1 espaço em direção ao espaço instável.', passos=1)],
    954900: [_hab('apos_derrotar', 'sofrer_horror', 'Capanga Híbrido: após derrotar em ataque, sofra 1 horror.', apenas_ataque=True, quantidade=1)],
    955300: [_hab('apos_derrotar', 'recompensa_carta', 'Tocado pelo Vazio (Recompensa): após derrotar em ataque, receba 1 feitiço.', apenas_ataque=True, tipo_carta='feitiço')],
    955600: [_hab('apos_ataque_monstro', 'descartar_concentracao', 'Fera Alterada: após atacar, descarte 1 ficha de concentração.', quantidade=1)],
    955900: [_hab('ao_desengajar', 'colocar_perdicao', 'Lealista da Loja: após desengajar, coloque 1 perdição no seu espaço.', espaco='proprio', quantidade=1)],
}

RELATED_CARDS = {
    23800: [43300],
    91500: [91600, 91700],
    91600: [91500, 91700],
    91700: [91500, 91600],
    92100: [92200, 92300],
    92200: [92100, 92300],
    92300: [92100, 92200],
    92400: [92500],
    92500: [92400],
    950500: [951000],
    951000: [950500],
}

PREY_PATTERNS = [
    (r'maior dinheiro', 'maior_dinheiro'),
    (r'menos dano', 'menos_dano'),
    (r'maior dano', 'maior_dano'),
    (r'maior \[Força\]', 'maior_forca'),
    (r'menor \[Força\]', 'menor_forca'),
    (r'menor \[Determinação\]', 'menor_determinacao'),
    (r'maior \[Determinação\]', 'maior_determinacao'),
    (r'menor \[Observação\]', 'menor_observacao'),
    (r'maior \[Observação\]', 'maior_observacao'),
    (r'menor \[Influência\]', 'menor_influencia'),
    (r'maior \[Influência\]', 'maior_influencia'),
    (r'menor \[Conhecimento\]', 'menor_conhecimento'),
    (r'maior \[Conhecimento\]', 'maior_conhecimento'),
    (r'mais itens', 'mais_itens'),
    (r'mais pistas', 'mais_pistas'),
    (r'mais aliados', 'mais_aliados'),
    (r'mais feitiços', 'mais_feiticos'),
    (r'mais espólios', 'mais_espolios'),
    (r'mais próximo', 'mais_proximo'),
]

SUBTYPE_WORDS = (
    'Humano', 'Humana', 'Turba', 'Sheldon', "O'Bannion", 'Serviçal', 'Servo',
    'Cultista', 'Aberração', 'Mi-Go', 'Noctétrico', 'Cria Disforme', 'Gug',
    'Lívido', 'Ghoul', 'Cão de Tíndalos', 'Espírito', 'Atormentado', 'Raivoso',
    'Hostil', 'da Loja', 'Sonhador', 'Prole Estelar', 'Fera-Lunar', 'Fera',
    'Abissal', 'Shantak', 'Byakhee',
)


def _extract_attributes(subtipo):
    if subtipo == 'Humano da Loja':
        return ['Humano', 'Loja']
    if subtipo == 'Cria Disforme':
        return ['Cria Disforme']
    if subtipo == 'Cão de Tíndalos':
        return ['Cão de Tíndalos']
    if subtipo == 'Prole Estelar':
        return ['Prole Estelar']
    if subtipo == 'Fera-Lunar':
        return ['Fera-Lunar']
    if subtipo == 'Turba Humana':
        return ['Turba', 'Humano']
    return [w for w in subtipo.split() if w]


def _parse_spawn(back):
    low = back.lower()
    if 'aparece no espaço instável' in low:
        return 'espaco_instavel'
    if 'aparece onde há mais perdição' in low:
        return 'maior_perdicao'
    if 'aparece na rua mais próxima do líder' in low:
        return 'rua_mais_proxima_lider'
    if 'aparece na rua mais próxima da presa' in low or 'aparece na rua da presa mais próxima' in low:
        return 'rua_mais_proxima_presa'
    return 'especifico_cenario'


def _parse_lurker(text):
    m = re.search(r'Espreitador—(.+)$', text, re.M)
    if not m:
        raise ValueError(f'Espreitador sem texto no verso: {text}')
    eff = m.group(1).strip()
    low = eff.lower()
    if 'mova uma perdição deste espaço para a ficha' in low:
        return dict(tipo='mover_perdicao_para_cenario', quantidade=1, texto=eff)
    if 'coloque uma perdição neste espaço' in low:
        return dict(tipo='perdicao_este_espaco', quantidade=1, texto=eff)
    if 'coloque uma perdição no espaço instável' in low:
        return dict(tipo='perdicao_espaco_instavel', quantidade=1, texto=eff)
    if 'coloque uma perdição no espaço adjacente com mais perdição' in low:
        return dict(tipo='perdicao_adjacente_mais_perdicao', quantidade=1, texto=eff)
    if 'coloque uma perdição em um espaço adjacente' in low or 'coloque uma perdição em qualquer espaço adjacente' in low:
        return dict(tipo='perdicao_adjacente', quantidade=1, texto=eff)
    if 'coloque uma perdição no morro do carrasco' in low:
        return dict(tipo='perdicao_espaco_fixo', espaco='Morro do Carrasco', quantidade=1, texto=eff)
    if 'coloque uma perdição na delegacia de polícia' in low:
        return dict(tipo='perdicao_espaco_fixo', espaco='Delegacia de Polícia', quantidade=1, texto=eff)
    if 'devolva uma ficha de [monstro]' in low:
        return dict(tipo='devolver_ficha_monstro_mito', quantidade=1, texto=eff)
    if 'líder pega duas fichas' in low:
        return dict(tipo='lider_compra_mito', quantidade=2, texto=eff)
    if 'líder pega uma ficha' in low:
        return dict(tipo='lider_compra_mito', quantidade=1, texto=eff)
    if 'cada investigador nesta vizinhança sofre dois danos' in low:
        return dict(tipo='vizinhanca_dano', quantidade=2, texto=eff)
    if 'cada investigador sofre um horror' in low:
        return dict(tipo='cada_investigador_horror', quantidade=1, texto=eff)
    if 'cada investigador sofre um dano' in low:
        return dict(tipo='cada_investigador_dano', quantidade=1, texto=eff)
    if 'investigador mais próximo sofre um horror' in low:
        return dict(tipo='mais_proximo_horror', quantidade=1, texto=eff)
    if 'investigador mais próximo fica atrasado' in low:
        return dict(tipo='mais_proximo_atrasado', texto=eff)
    if 'cada investigador descarta uma concentração' in low:
        return dict(tipo='cada_investigador_descarta_concentracao', quantidade=1, texto=eff)
    raise ValueError(f'Efeito Espreitador não reconhecido: {eff}')


def build_monsters(cards):
    out = {}
    for k, c in sorted(cards.items(), key=lambda kv: int(kv[0])):
        if c['kind'] != 'monstro':
            continue
        tts = int(k)
        face = c['sides']['Face']['text']
        back = c['sides']['Back']['text']
        flines = [l.strip() for l in face.splitlines() if l.strip()]
        blines = [l.strip() for l in back.splitlines() if l.strip()]
        nome_face = flines[0]
        nome_verso = blines[0]

        if 'Aliado (Monstro)' in face:
            forma_face = 'aliado_monstro'
        elif 'Condição (Monstro)' in face:
            forma_face = 'condicao_monstro'
        else:
            forma_face = 'monstro'

        m_sub = re.search(r'(?:Monstro|Aliado \(Monstro\)|Condição \(Monstro\))\s*[—-]\s*(.+)$', flines[1]) if len(flines) > 1 else None
        subtipo = m_sub.group(1).strip() if m_sub else ((c.get('monster') or {}).get('subtype') or '')
        if not subtipo and forma_face == 'condicao_monstro':
            mb = re.search(r'Monstro\s*[—-]\s*(.+)$', blines[1])
            subtipo = mb.group(1).strip() if mb else ''

        if forma_face == 'monstro':
            ms = re.search(
                r'Vida\s+(\d+)(\+?)\s+·\s+Dano\s+(\d+)\s+·\s+Horror\s+(\d+)\s+·\s+'
                r'Ataque\s+(\S+)\s+·\s+Modificador de ataque\s+([+\-−]?\d+)\s+·\s+'
                r'Evasão\s+(\S+)\s+·\s+Modificador de evasão\s+([+\-−]?\d+)',
                face,
            )
            if not ms:
                raise ValueError(f'Cabeçalho de combate não reconhecido em {tts}: {face}')
            vida_base = int(ms.group(1))
            elite = 1 if ms.group(2) == '+' else 0
            dano = int(ms.group(3))
            horror = int(ms.group(4))
            ataque_prof = ms.group(5)
            ataque_mod = int(ms.group(6).replace('−', '-'))
            evasao_prof = ms.group(7)
            evasao_mod = int(ms.group(8).replace('−', '-'))
            if elite == 1 and 'elite 1' not in face.lower():
                raise ValueError(f'Elite 1 ausente no texto de {tts}')
            sanidade_aliado = 0
        else:
            vida_base = 0
            elite = 0
            dano = 0
            horror = 0
            ataque_prof = ''
            ataque_mod = 0
            evasao_prof = ''
            evasao_mod = 0
            msan = re.search(r'Sanidade\s+(\d+)', face)
            sanidade_aliado = int(msan.group(1)) if msan else 0

        mmov = re.search(r'Movimento\s+(—|\*|\d+)', back)
        if not mmov:
            raise ValueError(f'Movimento ausente no verso de {tts}: {back}')
        mov_raw = mmov.group(1)
        if mov_raw == '—':
            movimento = 0
            movimento_direto = False
        elif mov_raw == '*':
            movimento = '*'
            movimento_direto = True
        else:
            movimento = int(mov_raw)
            movimento_direto = False

        espolio = '[Espólio]' in face
        low_all = (face + '\n' + back).lower()
        kws = []
        for kw, test in [
            ('alimentar_se', 'alimentar-se' in low_all),
            ('elite', elite == 1 or 'elite 1' in low_all),
            ('elusivo', 'elusivo' in low_all),
            ('encoberto', 'encoberto' in low_all),
            ('enorme', 'enorme' in low_all),
            ('implacavel', 'implacável' in low_all),
            ('incansavel', 'incansável' in low_all),
            ('nao_exaure', tts == 950400),
            ('observador', 'observador (' in low_all),
            ('perseguidor', 'perseguidor (' in low_all or 'perseguidor.' in low_all),
            ('retaliar', 'retaliar (' in low_all or 'retaliador (' in low_all),
        ]:
            if test:
                kws.append(kw)
        kws.sort()

        aparecimento = _parse_spawn(back)

        if 'Caçador—' in back:
            at_tipo = 'cacador'
            destino_patrulha = ''
            espreitador_efeito = {}
        elif 'Patrulheiro—' in back:
            at_tipo = 'patrulheiro'
            low_b = back.lower()
            if 'em direção ao espaço instável' in low_b or 'na direção do espaço instável' in low_b or 'diretamente para o espaço instável' in low_b:
                destino_patrulha = 'espaco_instavel'
            elif 'maior perdição' in low_b:
                destino_patrulha = 'maior_perdicao'
            else:
                raise ValueError(f'Destino Patrulheiro ausente em {tts}: {back}')
            espreitador_efeito = {}
        elif 'Espreitador—' in back:
            at_tipo = 'espreitador'
            destino_patrulha = ''
            espreitador_efeito = _parse_lurker(back)
        else:
            raise ValueError(f'Tipo de ativação ausente no verso de {tts}: {back}')

        presa = 'nenhuma'
        for pat, code in PREY_PATTERNS:
            if re.search(pat, back, re.I):
                presa = code
                break
        if at_tipo == 'cacador' and presa == 'nenhuma':
            raise ValueError(f'Caçador sem presa em {tts}: {back}')

        out[str(tts)] = dict(
            tts=tts,
            nome=nome_face,
            nome_verso=nome_verso,
            forma_face=forma_face,
            subtipo=subtipo,
            atributos_lista=_extract_attributes(subtipo),
            vida_base=vida_base,
            elite=elite,
            dano=dano,
            horror=horror,
            ataque_proficiencia=ataque_prof,
            ataque_mod=ataque_mod,
            evasao_proficiencia=evasao_prof,
            evasao_mod=evasao_mod,
            sanidade_aliado=sanidade_aliado,
            espolio=espolio,
            movimento=movimento,
            movimento_direto=movimento_direto,
            palavras_chave=kws,
            aparecimento=aparecimento,
            ativacao=dict(
                tipo=at_tipo,
                destino_patrulha=destino_patrulha,
                presa=presa,
                espreitador_efeito=espreitador_efeito,
            ),
            habilidades=SPECIAL_ABILITIES.get(tts, []),
            relacionadas=RELATED_CARDS.get(tts, []),
        )
    if len(out) != 92:
        raise ValueError(f'Esperados 92 monstros, obtidos {len(out)}')
    return out
