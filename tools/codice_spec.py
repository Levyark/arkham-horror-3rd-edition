"""Especificação declarativa canônica das 165 cartas do códice (#1–#165).

Fonte única de verdade para automação universal em Lua (TTS) e JavaScript (Web).
Cada transição, múltipla escolha, ação, gatilho, monstro épico e influência
externa é validado contra arkham.sqlite/biblioteca.json (incluindo 100% das
267 citações de `citations` e resolução de CardIDs externos).
"""
from collections import defaultdict
import json
import re


def _t(side, gatilho, tipo, alvo, condicao=None, escolha=None):
    row = dict(side=side, gatilho=gatilho, tipo=tipo, alvo=alvo)
    if condicao:
        row["condicao"] = condicao
    if escolha:
        row["escolha"] = escolha
    return row


def _ext(categoria, acao, alvo, detalhe="", card_ids=None):
    row = dict(categoria=categoria, acao=acao, alvo=alvo, detalhe=detalhe)
    if card_ids:
        row["card_ids"] = sorted(set(card_ids))
    return row


def _ch(cid, side, modo, descricao, opcoes):
    return dict(id=cid, side=side, modo=modo, descricao=descricao, opcoes=opcoes)


def _act(espaco, custo, teste, sucesso, falha, restricao=None):
    row = dict(espaco=espaco, custo=custo, teste=teste, sucesso=sucesso, falha=falha)
    if restricao:
        row["restricao"] = restricao
    return row


def _ep(nome, subtipo, vida_base, elite, ataque, evasao, dano, horror, movimento, espolio, keywords, habilidade=""):
    return dict(
        nome=nome, subtipo=subtipo, vida_base=vida_base, elite=elite,
        ataque=ataque, evasao=evasao, dano=dano, horror=horror,
        movimento=movimento, espolio=espolio, keywords=keywords, habilidade=habilidade,
    )


def _spec(
    scenario, role, *,
    transitions=(), choices=(), actions=(), triggers=(),
    externals=(), epico=None, citation_exceptions=(),
):
    return dict(
        scenario=scenario,
        role=role,
        transitions=list(transitions),
        choices=list(choices),
        actions=list(actions),
        triggers=list(triggers),
        externals=list(externals),
        epico=epico,
        citation_exceptions=list(citation_exceptions),
    )


# Famílias de CardIDs externos confirmadas no inventário Release 1.1
GANG_SHELDON = [23600, 23900, 24600, 24700]
GANG_OBANNION = [24100, 24300, 24400, 24800]
LODGE_MONSTERS = [91800, 91900, 92800, 951700, 954600, 955400, 955900]
DARK_PACTS_BASE = [589801, 589802, 589803, 589804, 589805, 589806]
DARK_PACTS_ALL = DARK_PACTS_BASE + [51800, 51900]
SPIRIT_MONSTERS = [91500, 91600, 91700, 92100, 92200, 92300, 92400, 92500]
CULTIST_MONSTERS = [950400, 951400, 952000, 952200, 952900, 953100, 953200, 953400, 953500, 953800, 953900, 954500, 954700, 954800, 955100]
DEEP_ONE_MONSTERS = [950700, 950900, 951800, 951900, 952100, 954900, 955000, 955200, 955800]
ABERRATION_MONSTERS = [24000, 92700, 953300, 955600]
FORMLESS_MONSTERS = [24500, 24900]
MOON_BEAST_MONSTERS = [950300, 950800, 951300]
THRALL_MONSTERS = [950500, 951000, 951200, 952600, 953700, 954400, 955300, 955500]
BLESSED_CURSED = [589700]
DRIVEN_FATIGUED = [103200]
TAINTED_ALL = [62100, 62101, 62102, 62103, 62104, 62105]
# 20 aliados e 18 feitiços / itens — resolvidos dinamicamente quando aplicável


def build_specs():
    S = {}

    # === GLOBAIS (#1, #2, #61) ===
    S[1] = _spec("global", "global",
        triggers=["perdicao_espaco>=4"],
        externals=[_ext("ficha", "redistribuir", "perdição", "Remove 3 do espaço; +1 nos demais da vizinhança e +1 na ficha do cenário")],
    )
    S[2] = _spec("global", "global",
        triggers=["perdicao_espaco>=3", "perdicao_vizinhanca>=5", "perdicao_vizinhanca==0", "encontro_em_anomalia"],
        externals=[_ext("baralho", "ativar", "Anomalia", "Substitui encontro em vizinhança com anomalia; desvia novas perdições para a ficha")],
    )
    S[61] = _spec("global", "global",
        triggers=["perdicao_vizinhanca>=6", "encontro_em_terror"],
        actions=[_act("vizinhança com terror", "ação", "Influência", "Descarta 1 ficha ou carta de terror por sucesso", "—")],
        externals=[_ext("baralho", "espalhar", "Terror", "Sob Ondas Tenebrosas p. 6: coloca ficha de terror + carta anexa; baralho vazio gera 1 perdição na ficha")],
    )

    # === AZATHOTH SE APROXIMA (#3–#9) ===
    S[3] = _spec("approach_of_azathoth", "capitulo",
        triggers=["pistas>=3", "perdicao>=3"],
        transitions=[
            _t("Face", "pistas>=3", "acrescentar", 4, "Sem remover #3"),
            _t("Face", "perdicao>=3", "virar", 3),
            _t("Back", "ao_virar", "acrescentar", 5),
            _t("Back", "ao_virar", "arquivar", 3),
        ],
        externals=[_ext("monstro", "aparecer_do_fundo", "Cultista", "Rua mais próxima do líder", CULTIST_MONSTERS)],
    )
    S[4] = _spec("approach_of_azathoth", "capitulo",
        triggers=["entrada", "revelar_marcador"],
        transitions=[
            _t("Face", "entrada", "virar", 4),
            _t("Back", "marcador_azul", "acrescentar", 6),
            _t("Back", "marcador_vermelho", "acrescentar", 7, "Lado verso se barreira destruída; frente caso contrário"),
            _t("Back", "ambos_coloridos", "arquivar", 4),
        ],
        actions=[_act("local com marcador oculto", "ação", "—", "Revela marcador (branco=descarta, azul=#6, vermelho=#7)", "—")],
        externals=[_ext("marcador", "distribuir", "5 marcadores ocultos (1 azul, 1 vermelho, 3 brancos)",
            "Gazeta de Arkham, Caverna Negra, Praça da Independência, Ilha Não Visitada, Lanchonete da Velma")],
    )
    S[5] = _spec("approach_of_azathoth", "capitulo",
        triggers=["pistas>=3", "perdicao>=7", "instrucao_de_#7"],
        transitions=[
            _t("Face", "pistas>=3_sem_marcadores", "acrescentar", 4),
            _t("Face", "perdicao>=7", "acrescentar", 8),
            _t("Face", "perdicao>=7", "acrescentar", 9),
            _t("Face", "perdicao>=7", "arquivar", 5),
        ],
        externals=[_ext("desfecho", "vitoria", "Investigadores", "Verso de #5 lido por #7")],
    )
    S[6] = _spec("approach_of_azathoth", "capitulo",
        triggers=["entrada"],
        actions=[_act("local do ritual (marcador azul)", "5 pistas da ficha", "—", "Remove marcador azul, vira #6 (barreira destruída)", "—")],
        externals=[_ext("monstro", "aparecer_do_fundo", "2 Cultistas", "No local do ritual", CULTIST_MONSTERS)],
    )
    S[7] = _spec("approach_of_azathoth", "capitulo",
        triggers=["entrada", "barreira_destruida"],
        transitions=[_t("Back", "acao_epicentro", "ler_verso", 5)],
        actions=[_act("epicentro (marcador vermelho)", "3 pistas da ficha", "—", "Lê verso de #5 (vitória)", "—", "Exige barreira destruída (#6 verso)")],
        externals=[_ext("mapa", "bloquear", "Epicentro", "Afasta investigadores 1 espaço (convenção ordem de assentos a partir do revelador)")],
    )
    S[8] = _spec("approach_of_azathoth", "estado",
        triggers=["entrada", "pistas_em_#8>=5", "perdicao>=13"],
        transitions=[
            _t("Face", "entrada", "arquivar", 4, "Se ativa"),
            _t("Face", "entrada", "arquivar", 6, "Se ativa"),
            _t("Face", "entrada", "arquivar", 7, "Se ativa"),
            _t("Face", "entrada", "virar", 8),
            _t("Back", "pistas_em_#8>=5", "ler_verso", 9, "Perdido no Tempo (vitória)"),
            _t("Back", "perdicao>=13", "ler_verso", 9, "Caos Cego (derrota)"),
        ],
        actions=[_act("epicentro (marcador vermelho)", "ação", "—", "Move para O Futuro (#9)", "—")],
        externals=[
            _ext("mito", "acrescentar", "1 Perdição + 1 Explosão de portais", "Ao repositório do mito"),
            _ext("marcador", "limpar", "Marcadores ocultos/coloridos", "Mantém só o vermelho (ou coloca no espaço inicial)"),
        ],
    )
    S[9] = _spec("approach_of_azathoth", "local",
        triggers=["substituicao_encontro", "perdicao_no_futuro"],
        transitions=[_t("Face", "acao_no_futuro", "mover_pista", 8, "Move 1 pista da ficha para #8")],
        actions=[_act("O Futuro", "ação", "Conhecimento -2", "Move 1 pista da ficha para #8", "—")],
        externals=[_ext("mapa", "novo_espaco", "O Futuro", "Sem adjacências; perdição desvia para ficha; encontro causa 2 horrores")],
    )

    # === BANQUETE PARA UMÔRDHOTH (#10–#19) ===
    S[10] = _spec("feast_for_umordhoth", "capitulo",
        triggers=["pistas>=3", "instrucao_direta_de_#11"],
        transitions=[
            _t("Face", "pistas>=3", "virar", 10, "Descarta pistas da ficha antes"),
            _t("Back", "ao_virar", "embaralhar_no_topo", 13, "Centro + 2 do topo"),
            _t("Back", "ao_virar", "embaralhar_no_topo", 14, "Zona Leste + 2 do topo"),
            _t("Back", "ao_virar", "embaralhar_no_topo", 15, "Ribeira + 2 do topo"),
            _t("Back", "ao_virar", "embaralhar_no_topo", 16, "Cidade Alta + 2 do topo"),
            _t("Back", "ao_virar", "embaralhar_no_topo", 17, "Zona Sul + 2 do topo"),
            _t("Back", "ao_virar", "acrescentar", 12),
            _t("Back", "ao_virar", "arquivar", 10),
        ],
        externals=[
            _ext("especial", "receber", "Lita Chantler", "Entregue ao investigador líder", [565608]),
            _ext("monstro", "aparecer_reservado", "Caçador Mascarado", "Engajado com o líder", [953100]),
            _ext("marcador", "distribuir", "5 marcadores ocultos", "1 em cada vizinhança de Arkham"),
            _ext("baralho", "embaralhar_no_topo", "Encontros de bairro (5 zonas)", "Insere #13–#17 nas 2 primeiras cartas"),
        ],
    )
    S[11] = _spec("feast_for_umordhoth", "capitulo",
        triggers=["perdicao>=8", "marcadores_em_#12>=5"],
        transitions=[
            _t("Face", "perdicao>=8", "virar", 11),
            _t("Back", "se_#10_ativa", "virar", 10, "Virada direta sem descartar pistas"),
            _t("Back", "ao_virar", "aparecer_epico", 19, "No Morro do Carrasco"),
            _t("Back", "ao_virar", "acrescentar", 18),
            _t("Back", "ao_virar", "arquivar", 11),
        ],
        externals=[_ext("epico", "aparecer", "Umôrdhoth (#19)", "Morro do Carrasco", [590913])],
    )
    S[12] = _spec("feast_for_umordhoth", "estado",
        triggers=["adorador_aparece", "adorador_derrotado", "marcadores>=5"],
        transitions=[_t("Face", "marcadores>=5_e_#11_ativa", "virar", 11)],
        externals=[
            _ext("marcador", "controlar", "Adoradores derrotados", "Remove marcador da vizinhança ao aparecer; põe marcador na ficha ao derrotar"),
            _ext("desfecho", "vitoria", "Investigadores", "Verso de #12 lido ao derrotar #19"),
        ],
    )
    for num, cid, dest, eng in [
        (13, 952200, "Engajado com o investigador", True),
        (14, 953800, "Delegacia de Polícia", False),
        (15, 953500, "Cemitério", False),
        (16, 952000, "Hospital de Sta. Maria", False),
        (17, 953900, "Sociedade Histórica", False),
    ]:
        S[num] = _spec("feast_for_umordhoth", "encontro",
            triggers=["encontro_de_bairro"],
            transitions=[_t("Face", "apos_encontro", "arquivar", num)],
            externals=[
                _ext("monstro", "aparecer_reservado", f"Adorador ({cid})", dest, [cid]),
                _ext("baralho", "devolver", "Baralho de vizinhança correspondente", "Carta de arquivo com 3 trechos locais"),
            ],
        )
    S[18] = _spec("feast_for_umordhoth", "desfecho",
        triggers=["epico_derrotado", "perdicao>=15"],
        transitions=[
            _t("Face", "epico_derrotado", "virar", 12, "Vitória"),
            _t("Face", "perdicao>=15", "virar", 18, "Derrota"),
        ],
        externals=[_ext("epico", "modificar_vida", "Umôrdhoth (#19)", "-2 Vida por marcador na ficha", [590913])],
    )
    S[19] = _spec("feast_for_umordhoth", "epico",
        triggers=["ativacao_epico", "ao_atacar_epico"],
        epico=_ep("Umôrdhoth", "Ancião", 8, 4, -2, -1, 3, 3, 1, True, ["Enorme", "Caçador", "Elite 4"],
                  "Ao atacar, pode gastar pistas da ficha para +1 dano por pista."),
        externals=[_ext("desfecho", "condicao_vitoria", "Derrotar Umôrdhoth", "Vira #12")],
    )

    # === VÉU DO CREPÚSCULO (#20–#28) ===
    S[20] = _spec("veil_of_twilight", "capitulo",
        triggers=["pistas+perdicao>=2"],
        transitions=[
            _t("Face", "pistas+perdicao>=2", "virar", 20),
            _t("Back", "ao_virar", "virar", 21),
            _t("Back", "algum_investigador_aderiu", "acrescentar", 24, escolha="adesao_loja"),
            _t("Back", "algum_investigador_aderiu", "acrescentar", 25, escolha="adesao_loja"),
            _t("Back", "nenhum_aderiu", "acrescentar", 22, escolha="adesao_loja"),
            _t("Back", "ao_virar", "arquivar", 20),
        ],
        choices=[_ch("adesao_loja", "Back", "individual", "Qualquer investigador pode receber Pacto Obscuro para se juntar à Loja", [
            dict(id="aderir", rotulo="Aceitar Pacto Obscuro e juntar-se à Loja", passos=["receber_pacto", "acrescentar_24", "acrescentar_25"]),
            dict(id="recusar", rotulo="Recusar a Loja (se nenhum aderir)", passos=["embaralhar_loja", "mito_monstro_explosao", "acrescentar_22"]),
        ])],
        externals=[
            _ext("condicao", "receber_opcional", "Pacto Obscuro", "Se aderir à Loja", DARK_PACTS_BASE),
            _ext("monstro", "embaralhar_reservados", "Monstros da Loja", "Se ninguém aderir", LODGE_MONSTERS),
            _ext("mito", "acrescentar", "1 Monstro + 1 Explosão de portais", "Se ninguém aderir"),
        ],
    )
    S[21] = _spec("veil_of_twilight", "estado",
        triggers=["anomalia_aparece", "acao_curar_cicatriz"],
        actions=[_act("espaço com cicatriz aberta", "2 pistas da ficha", "—", "Vira cicatriz para curada", "—", "Após virar #21")],
        externals=[_ext("marcador", "cicatriz", "Cicatrizes no véu", "Marcador branco por vizinhança; curada não espalha perdição no Acerto")],
    )
    S[22] = _spec("veil_of_twilight", "capitulo",
        triggers=["primeira_cura", "perdicao>=6"],
        transitions=[
            _t("Face", "primeira_cura", "virar", 22, "Eureka!"),
            _t("Face", "perdicao>=6", "virar", 22, "Rachadura na Realidade"),
            _t("Back", "eureka", "acrescentar", 23),
            _t("Back", "rachadura", "ler_verso", 26),
            _t("Back", "ao_virar", "arquivar", 22),
        ],
        externals=[_ext("marcador", "cicatriz", "2 cicatrizes (Eureka!) ou 1 (Rachadura)", "Em vizinhanças distintas sem cicatriz")],
    )
    S[23] = _spec("veil_of_twilight", "capitulo",
        triggers=["cicatrizes_curadas>=3", "perdicao>=8"],
        transitions=[
            _t("Face", "cicatrizes_curadas>=3", "virar", 23, "A Passagem está Fechada (vitória)"),
            _t("Face", "perdicao>=8", "virar", 23, "Ruína"),
            _t("Back", "ruina", "ler_verso", 26),
            _t("Back", "ruina", "arquivar", 23),
        ],
        externals=[_ext("desfecho", "vitoria", "Investigadores", "3 cicatrizes curadas")],
    )
    S[24] = _spec("veil_of_twilight", "capitulo",
        triggers=["primeira_cura", "perdicao>=6"],
        transitions=[
            _t("Face", "primeira_cura", "virar", 24, "Armazenando Energia"),
            _t("Face", "perdicao>=6", "virar", 24, "A Chave Prateada"),
            _t("Back", "permanecer", "acrescentar", 26, escolha="lealdade_loja"),
            _t("Back", "trair", "ler_verso", 26, escolha="lealdade_loja"),
            _t("Back", "chave_prateada", "ler_verso", 26),
            _t("Back", "ao_virar", "arquivar", 24),
        ],
        choices=[_ch("lealdade_loja", "Back", "grupo", "Permanecer leal à Loja ou trair Carl Sanford", [
            dict(id="permanecer", rotulo="Permanecer leal à Loja", passos=["acrescentar_26", "arquivar_24"]),
            dict(id="trair", rotulo="Trair Carl Sanford", passos=["ler_verso_26", "arquivar_24"]),
        ])],
        externals=[_ext("marcador", "cicatriz", "1 cicatriz (A Chave Prateada)", "Em vizinhança sem cicatriz")],
    )
    S[25] = _spec("veil_of_twilight", "estado",
        triggers=["tres_curas_com_#26"],
        actions=[_act("vizinhança com anomalia", "ação", "Conhecimento -1", "Move-se para qualquer espaço em vizinhança com anomalia", "Move-se ao espaço instável e sofre 1 horror")],
        externals=[_ext("desfecho", "vitoria", "Leais à Loja", "Verso de #25 ao curar 3 cicatrizes com #26 ativa")],
    )
    S[26] = _spec("veil_of_twilight", "capitulo",
        triggers=["entrada", "cicatrizes_curadas>=3", "perdicao>=9"],
        transitions=[
            _t("Face", "cicatrizes_curadas>=3", "virar", 25, "Vitória da Loja"),
            _t("Face", "perdicao>=9", "virar", 26, "Como um Deus"),
            _t("Back", "ao_virar", "aparecer_epico", 28, "Na Sociedade Histórica"),
            _t("Back", "ao_virar", "acrescentar", 27),
            _t("Back", "ao_virar", "arquivar", 26),
        ],
        externals=[_ext("marcador", "cicatriz", "2 cicatrizes ao entrar", "Em vizinhanças distintas sem cicatriz")],
    )
    S[27] = _spec("veil_of_twilight", "desfecho",
        triggers=["encontro_carl_sanford", "epico_derrotado", "perdicao>=13"],
        transitions=[
            _t("Face", "epico_derrotado", "virar", 27, "Arkham Estigmatizada (vitória)"),
            _t("Face", "perdicao>=13", "virar", 27, "A Chave e o Portal (derrota)"),
        ],
        externals=[_ext("encontro", "interromper", "Menções a Carl Sanford (7 trechos)", "Serviçal (#28) move, engaja e causa dano/horror")],
    )
    S[28] = _spec("veil_of_twilight", "epico",
        triggers=["ativacao_epico", "desengajar"],
        epico=_ep("Serviçal de Yog-Sothoth", "Servo Humano", 2, 2, 0, 0, 2, 2, "—", True, ["Espreitador", "Elite 2"],
                  "+3 Vida por cicatriz aberta. Ao desengajar, coloca 1 perdição no espaço."),
        externals=[_ext("marcador", "modificar_vida", "Cicatrizes abertas", "+3 Vida por cicatriz não curada")],
    )

    # === ECOS DAS PROFUNDEZAS (#29–#40) ===
    S[29] = _spec("echoes_of_the_deep", "capitulo",
        triggers=["pistas>=3"],
        transitions=[
            _t("Face", "pistas>=3", "virar", 29),
            _t("Back", "ao_virar", "acrescentar", 31),
            _t("Back", "ao_virar", "separar", 32),
            _t("Back", "ao_virar", "separar", 33),
            _t("Back", "ao_virar", "separar", 34),
            _t("Back", "ao_virar", "separar", 35),
            _t("Back", "ao_virar", "arquivar", 29),
        ],
    )
    S[30] = _spec("echoes_of_the_deep", "capitulo",
        triggers=["perdicao>=4"],
        transitions=[
            _t("Face", "perdicao>=4", "virar", 30),
            _t("Back", "ao_virar", "aparecer_epico", 39, "Na Ilha Não Visitada"),
            _t("Back", "ao_virar", "acrescentar", 37),
            _t("Back", "ao_virar", "arquivar", 30),
        ],
    )
    S[31] = _spec("echoes_of_the_deep", "capitulo",
        triggers=["marcadores>=4"],
        actions=[_act("Observatório", "2 pistas da ficha", "—", "Sorteia e anexa #32–#35 ao bairro correspondente", "—")],
        transitions=[
            _t("Face", "marcadores>=4_sem_#38", "virar", 31, "Para as Docas do Rio!"),
            _t("Face", "marcadores>=4_com_#38", "virar", 31, "Antes Tarde do que Nunca"),
            _t("Back", "para_docas", "acrescentar", 36),
            _t("Back", "ao_virar", "arquivar", 31),
        ],
        citation_exceptions=[dict(target=38, motivo="Verificação condicional: 'se a carta 38 estiver no códice'")],
    )
    for num, zone, skill in [
        (32, "Ribeira", "Força"), (33, "Centro", "Observação"),
        (34, "Zona Norte", "Influência"), (35, "Universidade do Miskatonic", "Determinação"),
    ]:
        S[num] = _spec("echoes_of_the_deep", "anexo",
            triggers=["apos_encontro_" + zone],
            actions=[_act(zone, "opcional; espólios = +1 dado cada", f"{skill} -2", "Vira carta, +1 marcador na ficha e arquiva", "Sem penalidade")],
            externals=[_ext("baralho", "anexar", f"Vizinhança {zone}", f"Teste opcional {skill} −2 após encontro")],
        )
    S[36] = _spec("echoes_of_the_deep", "desfecho",
        triggers=["acao_docas"],
        actions=[_act("Docas do Rio", "opcional; espólios = +1 dado cada", "Conhecimento -2", "Vira #36 (vitória)", "—")],
        externals=[_ext("desfecho", "vitoria", "Investigadores", "Fecha o portal nas Docas do Rio")],
    )
    S[37] = _spec("echoes_of_the_deep", "capitulo",
        triggers=["perdicao>=9"],
        transitions=[
            _t("Face", "perdicao>=9", "virar", 37),
            _t("Back", "ao_virar", "arquivar", 36, "Se ativa"),
            _t("Back", "ao_virar", "aparecer_epico", 40, "Nas Docas do Rio"),
            _t("Back", "ao_virar", "acrescentar", 38),
            _t("Back", "ao_virar", "arquivar", 37),
        ],
    )
    S[38] = _spec("echoes_of_the_deep", "desfecho",
        triggers=["epico_derrotado", "vida_cthulhu<=dano", "perdicao>=13"],
        transitions=[
            _t("Face", "cthulhu_derrotado", "virar", 38, "Vitória (Guia 467.9 inclui Vida 0 no solo)"),
            _t("Face", "perdicao>=13", "virar", 38, "Derrota"),
        ],
        externals=[_ext("epico", "modificar_vida", "Cthulhu (#40)", "-3 Vida por marcador na ficha", [590934])],
    )
    S[39] = _spec("echoes_of_the_deep", "epico",
        triggers=["ativacao_epico"],
        epico=_ep("Serviçal de R'lyeh", "Prole Estelar", 4, 2, -2, -1, 2, 2, "—", True, ["Enorme", "Espreitador", "Elite 2"],
                  "Espreitador: cada investigador sofre 1 horror."),
    )
    S[40] = _spec("echoes_of_the_deep", "epico",
        triggers=["ativacao_epico"],
        epico=_ep("Cthulhu", "Ancião", 8, 4, -3, -1, 3, 3, "—", True, ["Enorme", "Espreitador", "Elite 4"],
                  "Espreitador: cada investigador sofre 1 horror."),
    )

    # === TIROS NA ESCURIDÃO (#41–#52) ===
    S[41] = _spec("shots_in_the_dark", "capitulo",
        triggers=["fichas_cenario>=3", "acerto", "perdicao>=6"],
        transitions=[
            _t("Face", "fichas_cenario>=3", "acrescentar", 51),
            _t("Face", "fichas_cenario>=3", "virar", 41),
            _t("Back", "perdicao>=6", "acrescentar", 52),
            _t("Back", "perdicao>=6", "arquivar", 41),
        ],
        externals=[_ext("acerto", "perdicao", "Monstros humanos", "Verso: +1 perdição em cada espaço com monstro humano")],
    )
    S[42] = _spec("shots_in_the_dark", "alianca",
        triggers=["obannion_derrotado"],
        choices=[_ch("alianca_sheldon", "Face", "grupo", "Ao derrotar um O'Bannion, propor aliança com Sheldon ou recusar", [
            dict(id="propor", rotulo="Virar #42 (Aliança Sheldon)", passos=["embaralhar_obannion", "mito_perdicao", "aleijador", "acrescentar_44_45_sheldon", "arquivar_42_43"]),
            dict(id="recusar", rotulo="Recusar", passos=["embaralhar_1_obannion", "lider_compra_mito"]),
        ])],
        transitions=[
            _t("Back", "ao_virar", "acrescentar", 44, "Lado Aliança Sheldon", "alianca_sheldon"),
            _t("Back", "ao_virar", "acrescentar", 45, "Lado Aliança Sheldon", "alianca_sheldon"),
            _t("Back", "ao_virar", "arquivar", 42),
            _t("Back", "ao_virar", "arquivar", 43),
        ],
        externals=[
            _ext("monstro", "embaralhar_reservados", "Gangue O'Bannion", "Todos (ou 1 se recusar)", GANG_OBANNION),
            _ext("mito", "acrescentar", "1 Perdição", "Ao repositório do mito"),
            _ext("especial", "receber", "Aleijador", "Reputação entregue a 1 investigador", [43800]),
        ],
    )
    S[43] = _spec("shots_in_the_dark", "alianca",
        triggers=["sheldon_derrotado"],
        choices=[_ch("alianca_obannion", "Face", "grupo", "Ao derrotar um Sheldon, propor aliança com O'Bannion ou recusar", [
            dict(id="propor", rotulo="Virar #43 (Aliança O'Bannion)", passos=["embaralhar_sheldon", "mito_monstro", "limpador", "acrescentar_44_45_obannion", "arquivar_42_43"]),
            dict(id="recusar", rotulo="Recusar", passos=["embaralhar_1_sheldon", "lider_compra_mito"]),
        ])],
        transitions=[
            _t("Back", "ao_virar", "acrescentar", 44, "Lado Aliança O'Bannion", "alianca_obannion"),
            _t("Back", "ao_virar", "acrescentar", 45, "Lado Aliança O'Bannion", "alianca_obannion"),
            _t("Back", "ao_virar", "arquivar", 43),
            _t("Back", "ao_virar", "arquivar", 42),
        ],
        externals=[
            _ext("monstro", "embaralhar_reservados", "Gangue Sheldon", "Todos (ou 1 se recusar)", GANG_SHELDON),
            _ext("mito", "acrescentar", "1 Monstro", "Ao repositório do mito"),
            _ext("especial", "receber", "Limpador", "Reputação entregue a 1 investigador", [44600]),
        ],
    )
    S[44] = _spec("shots_in_the_dark", "alianca",
        triggers=["inimigo_derrotado", "dano_cenario>=4", "horror_cenario>=4"],
        actions=[
            _act("Fortaleza Sheldon (Face)", "ação", "Influência", "2 danos em monstro O'Bannion + $1", "—"),
            _act("Fortaleza O'Bannion (Back)", "ação", "Influência", "2 danos em monstro Sheldon + concentrar", "—"),
        ],
        transitions=[
            _t("Face", "dano_cenario>=4", "acrescentar", 49),
            _t("Face", "dano_cenario>=4", "arquivar", 44),
            _t("Face", "dano_cenario>=4", "arquivar", 45),
            _t("Back", "horror_cenario>=4", "acrescentar", 48),
            _t("Back", "horror_cenario>=4", "arquivar", 44),
            _t("Back", "horror_cenario>=4", "arquivar", 45),
        ],
        externals=[
            _ext("monstro", "causar_dano", "O'Bannion / Sheldon", "2 danos em qualquer espaço", GANG_SHELDON + GANG_OBANNION),
        ],
    )
    S[45] = _spec("shots_in_the_dark", "alianca",
        triggers=["acerto"],
        actions=[
            _act("Fortaleza O'Bannion (Face)", "ação", "Influência -1", "Acrescenta #46", "—"),
            _act("Fortaleza Sheldon (Back)", "ação", "Influência -1", "Acrescenta #46", "—"),
        ],
        transitions=[
            _t("Face", "acao_fortaleza", "acrescentar", 46),
            _t("Back", "acao_fortaleza", "acrescentar", 46),
        ],
        choices=[_ch("acerto_45", "Face", "grupo", "Acerto: fazer aparecer monstro rival ou pôr perdição em La Bella Luna / Docas do Rio", [
            dict(id="monstro", rotulo="Fazer aparecer monstro rival", passos=["aparecer_rival"]),
            dict(id="perdicao", rotulo="Colocar 1 perdição no espaço indicado", passos=["perdicao_local"]),
        ])],
        externals=[_ext("monstro", "aparecer", "O'Bannion (Face) / Sheldon (Back)", "Ou 1 perdição em La Bella Luna / Docas do Rio", GANG_SHELDON + GANG_OBANNION)],
    )
    S[46] = _spec("shots_in_the_dark", "alianca",
        triggers=["entrada", "sheldon_derrotado", "obannion_derrotado", "acerto"],
        actions=[_act("qualquer espaço", "ação", "Influência", "Descarta até N perdições ou monstros humanos no espaço (não derrotados)", "—")],
        transitions=[
            _t("Face", "entrada", "arquivar", 44),
            _t("Face", "entrada", "arquivar", 45),
            _t("Face", "acerto", "virar", 46),
            _t("Back", "desequilibrio_com_marcador_branco", "acrescentar", 47),
            _t("Back", "desequilibrio_com_marcador_branco", "arquivar", 46),
        ],
        externals=[
            _ext("monstro", "embaralhar_reservados", "Gangues Sheldon e O'Bannion", "Todos os monstros separados", GANG_SHELDON + GANG_OBANNION),
            _ext("marcador", "controlar", "Marcador branco (1ª vítima)", "Permanece em #47 ao transicionar"),
        ],
    )
    S[47] = _spec("shots_in_the_dark", "desfecho",
        triggers=["entrada", "aliado_ou_investigador_derrotado", "acerto", "vitimas>=4"],
        transitions=[_t("Face", "vitimas>=4", "virar", 47, "Derrota")],
        externals=[
            _ext("monstro", "aparecer", "1 Serviçal", "Ao entrar", [23900, 24800, 950500, 951000, 952600, 953700, 954400, 955300, 955500]),
            _ext("baralho", "descartar_topo", "Baralho de aliados", "Acerto: carta do topo é derrotada (+1 vítima)"),
        ],
    )
    S[48] = _spec("shots_in_the_dark", "desfecho",
        triggers=["entrada", "acerto", "bases_sheldon_derrotadas"],
        transitions=[_t("Face", "todas_bases_derrotadas", "virar", 48, "Vitória O'Bannion")],
        externals=[
            _ext("monstro", "remover_e_acerto", "Sheldon / O'Bannion / Corben Bouchard", "Remove O'Bannion; Acerto cura ou traz Corben Bouchard", [23900] + GANG_OBANNION),
            _ext("marcador", "distribuir", "Bases Sheldon", "1 marcador branco por rua não arborizada (1 Vida/investigador)"),
        ],
    )
    S[49] = _spec("shots_in_the_dark", "desfecho",
        triggers=["entrada", "acerto", "fortaleza_obannion_derrotada"],
        transitions=[_t("Face", "fortaleza_derrotada", "virar", 49, "Vitória Sheldon")],
        externals=[
            _ext("monstro", "remover_e_acerto", "Sheldon / Siobhan Riley", "Remove Sheldon; Acerto traz Siobhan ou causa 1 dano + 1 horror", [24800] + GANG_SHELDON),
        ],
    )
    S[50] = _spec("shots_in_the_dark", "desfecho",
        triggers=["fortalezas_com_4_pistas"],
        actions=[_act("fortaleza de gangue", "ação", "Determinação -1 (+1/+2 dados)", "Move até N pistas da ficha para a fortaleza", "—")],
        transitions=[_t("Face", "cada_fortaleza>=4_pistas", "virar", 50, "Vitória pacífica")],
        externals=[_ext("desfecho", "vitoria", "Investigadores", "Paz entre Sheldon e O'Bannion")],
    )
    S[51] = _spec("shots_in_the_dark", "capitulo",
        triggers=["pistas>=4", "pistas>=6"],
        transitions=[
            _t("Face", "pistas>=4", "virar", 51),
            _t("Back", "pistas>=6", "acrescentar", 50),
            _t("Back", "pistas>=6", "arquivar", 51),
        ],
        externals=[_ext("mito", "acrescentar", "1 Em branco", "Ao virar #51")],
    )
    S[52] = _spec("shots_in_the_dark", "desfecho",
        triggers=["entrada", "acerto", "perdicao>=12"],
        transitions=[_t("Face", "perdicao>=12", "virar", 52, "Derrota")],
        externals=[
            _ext("mito", "acrescentar", "1 Explosão de portais", "Ao entrar"),
            _ext("acerto", "perdicao_e_horror", "Monstros humanos", "+1 perdição no espaço e 1 horror em cada investigador/aliado na vizinhança (não transfere se rua)"),
        ],
    )

    # === O SILÊNCIO DE TSATHOGGUA (#53–#60) ===
    S[53] = _spec("silence_of_tsathoggua", "capitulo",
        triggers=["perdicao>=2", "monstro_branco_derrotado", "marcadores>=2", "perdicao>=5"],
        transitions=[
            _t("Face", "perdicao>=2", "virar", 53),
            _t("Back", "marcadores>=2", "acrescentar", 57),
            _t("Back", "perdicao>=5", "acrescentar", 59, "Sem remover #53"),
        ],
        externals=[_ext("monstro", "aparecer", "1 Aberração com marcador branco (Elite 1)", "Na Caverna Negra", ABERRATION_MONSTERS)],
    )
    S[54] = _spec("silence_of_tsathoggua", "capitulo",
        triggers=["pistas>=2", "revelar_marcador"],
        actions=[_act("local com marcador oculto", "ação", "—", "Vermelho=descarta, Verde=#55 na Zona Norte, Azul=#56 na Cidade Alta", "—")],
        transitions=[
            _t("Face", "pistas>=2", "virar", 54),
            _t("Back", "marcador_verde", "anexar", 55, "Ao baralho da Zona Norte"),
            _t("Back", "marcador_azul", "anexar", 56, "Ao baralho da Cidade Alta"),
            _t("Back", "verde_e_azul_revelados", "arquivar", 54),
        ],
        externals=[_ext("marcador", "distribuir", "3 marcadores ocultos (verde, azul, vermelho)", "Caverna Negra, Prédio de Ciências, Ilha Não Visitada")],
    )
    S[55] = _spec("silence_of_tsathoggua", "anexo",
        triggers=["apos_encontro_Zona Norte", "marcadores>=2"],
        actions=[_act("Zona Norte (pós-encontro)", "2 pistas da ficha (se passar)", "Observação", "Vira #55, move verde para ficha", "—")],
        transitions=[
            _t("Back", "marcadores>=2", "acrescentar", 57),
            _t("Back", "ao_virar", "arquivar", 55),
        ],
    )
    S[56] = _spec("silence_of_tsathoggua", "anexo",
        triggers=["apos_encontro_Cidade Alta", "marcadores>=2"],
        actions=[_act("Cidade Alta (pós-encontro)", "2 pistas da ficha (se passar)", "Determinação", "Vira #56, move azul para ficha", "—")],
        transitions=[
            _t("Back", "marcadores>=2", "acrescentar", 57),
            _t("Back", "ao_virar", "arquivar", 56),
        ],
    )
    S[57] = _spec("silence_of_tsathoggua", "desfecho",
        triggers=["marcadores>=5"],
        actions=[_act("Prédio de Ciências", "X >= 1 pista da ficha", "X dados", "+1 marcador na ficha", "—", "Convenção: exige ao menos 1 pista")],
        transitions=[_t("Face", "marcadores>=5", "virar", 57, "Vitória")],
    )
    S[58] = _spec("silence_of_tsathoggua", "desfecho",
        triggers=["epico_derrotado", "perdicao_cenario", "tsathoggua_na_cidade_alta"],
        transitions=[
            _t("Face", "epico_derrotado", "virar", 58, "Arkham Recuperada (vitória)"),
            _t("Face", "tsathoggua_na_cidade_alta", "virar", 58, "Arkham Devorada (derrota)"),
        ],
        externals=[_ext("mapa", "devorar", "Peças de mapa e investigadores", "Ao sair de uma peça, ela é devorada")],
    )
    S[59] = _spec("silence_of_tsathoggua", "capitulo",
        triggers=["entrada", "perdicao>=9"],
        transitions=[
            _t("Face", "perdicao>=9", "virar", 59),
            _t("Back", "ao_virar", "aparecer_epico", 60, "Botica de Curiosidades (-2 Vida/marcador)"),
            _t("Back", "ao_virar", "acrescentar", 58),
            _t("Back", "ao_virar", "arquivar", 59),
        ],
        externals=[
            _ext("mapa", "remover_peca", "Ponte Erwin (Comercial ↔ Universidade)", "2 danos + deslocar ocupantes"),
            _ext("mito", "substituir", "1 Em branco → 1 Explosão (Face); 1 Em branco → 1 Perdição (Back)", "Ao repositório do mito"),
            _ext("monstro", "aparecer", "1 Cria Disforme com marcador branco", "No Morro do Carrasco", FORMLESS_MONSTERS),
        ],
    )
    S[60] = _spec("silence_of_tsathoggua", "epico",
        triggers=["ativacao_epico", "ao_atacar"],
        epico=_ep("Tsathoggua", "Ancião", 8, 4, -3, 0, 2, 2, "—", True, ["Enorme", "Espreitador", "Elite 4"],
                  "Espreitador: devolve Explosão de portais ao mito. Após atacar, atrasado ou +1 horror."),
        externals=[_ext("mito", "devolver", "1 Explosão de portais", "Espreitador")],
    )

    # === TIRANOS DA RUÍNA (#62–#75) ===
    S[62] = _spec("tyrants_of_ruin", "capitulo",
        triggers=["perdicao>=4", "perdicao>=8", "acerto"],
        transitions=[
            _t("Face", "perdicao>=4", "virar", 62),
            _t("Back", "perdicao>=8", "acrescentar", 73),
            _t("Back", "perdicao>=8", "arquivar", 62),
        ],
        externals=[_ext("acerto", "perdicao", "Vizinhanças sem rotas", "1 perdição em cada vizinhança sem rota")],
    )
    S[63] = _spec("tyrants_of_ruin", "capitulo",
        triggers=["pistas>=2"],
        transitions=[
            _t("Face", "pistas>=2", "virar", 63),
            _t("Back", "ao_virar", "separar", 68, "Baralho de investigações"),
            _t("Back", "ao_virar", "separar", 69, "Baralho de investigações"),
            _t("Back", "ao_virar", "separar", 70, "Baralho de investigações"),
            _t("Back", "ao_virar", "separar", 71, "Baralho de investigações"),
            _t("Back", "ao_virar", "acrescentar", 64),
            _t("Back", "ao_virar", "arquivar", 63),
        ],
    )
    S[64] = _spec("tyrants_of_ruin", "estado",
        triggers=["analisar_pista", "encontro_em_rota", "reliquia_revelada", "tres_reliquias_reveladas", "acerto"],
        transitions=[
            _t("Face", "primeira_reliquia_revelada", "acrescentar", 65, "Se #65 estiver no arquivo"),
            _t("Face", "tres_reliquias_reveladas", "virar", 64),
        ],
        externals=[
            _ext("marcador", "rota", "Rotas (marcadores brancos)", "Ao analisar pista, pode descartá-la e pôr rota na vizinhança com mais perdição sem rota"),
            _ext("mito", "substituir", "1 Monstro → 1 Em branco", "Ao virar #64"),
        ],
    )
    S[65] = _spec("tyrants_of_ruin", "capitulo",
        choices=[_ch("escolha_65", "Face", "grupo", "Escolha um: atrair Pai Dagon, atrair Mãe Hidra ou arquivar #65 (< 3 relíquias coletivo)", [
            dict(id="dagon", rotulo="Descartar relíquia abissal: invocar Pai Dagon (#74) e acrescentar #66", passos=["descartar_reliquia", "aparecer_74", "acrescentar_66"]),
            dict(id="hidra", rotulo="Descartar relíquia abissal: invocar Mãe Hidra (#75) e acrescentar #67", passos=["descartar_reliquia", "aparecer_75", "acrescentar_67"]),
            dict(id="arquivar", rotulo="Devolver #65 ao arquivo (< 3 relíquias no grupo)", condicao="reliquias_coletivo<3", passos=["arquivar_65"]),
        ])],
        transitions=[
            _t("Face", "opcao_dagon", "aparecer_epico", 74, "Recife do Diabo", "escolha_65"),
            _t("Face", "opcao_dagon", "acrescentar", 66, escolha="escolha_65"),
            _t("Face", "opcao_hidra", "aparecer_epico", 75, "Recife do Diabo", "escolha_65"),
            _t("Face", "opcao_hidra", "acrescentar", 67, escolha="escolha_65"),
            _t("Face", "opcao_arquivar", "arquivar", 65, "Coletivo < 3 relíquias", "escolha_65"),
        ],
        externals=[_ext("epico", "escolher_invocacao", "Pai Dagon (#74) ou Mãe Hidra (#75)", "No Recife do Diabo", [51013, 51014])],
    )
    S[66] = _spec("tyrants_of_ruin", "desfecho",
        triggers=["dagon_derrotado", "acerto", "hidra_derrotada"],
        transitions=[
            _t("Face", "acerto_com_dagon_derrotado", "virar", 66),
            _t("Back", "ao_virar", "aparecer_epico", 75, "No Recife do Diabo"),
            _t("Back", "hidra_derrotada", "virar", 65, "Vitória"),
            _t("Face", "dagon_derrotado", "anexar", 74, "Coloca sob #66 em vez de arquivar"),
        ],
        externals=[_ext("acerto", "dano_horror_ou_pista", "1 dano + 1 horror em todos", "Verso: evitável gastando 1 pista da ficha")],
    )
    S[67] = _spec("tyrants_of_ruin", "desfecho",
        triggers=["hidra_derrotada", "acerto", "dagon_derrotado"],
        transitions=[
            _t("Face", "acerto_com_hidra_derrotada", "virar", 67),
            _t("Back", "ao_virar", "aparecer_epico", 74, "No Recife do Diabo"),
            _t("Back", "dagon_derrotado", "virar", 65, "Vitória"),
            _t("Face", "hidra_derrotada", "anexar", 75, "Coloca sob #67 em vez de arquivar"),
        ],
        externals=[_ext("monstro", "aparecer", "1 Abissal no espaço de Dagon", "Verso/Acerto: evitável gastando 1 pista", DEEP_ONE_MONSTERS)],
    )
    S[68] = _spec("tyrants_of_ruin", "artefato",
        triggers=["inicio_turno", "acerto"],
        externals=[_ext("ficha", "concentracao", "Relíquia Abissal", "+1 proficiência por ficha nesta carta; Acerto descarta")],
    )
    S[69] = _spec("tyrants_of_ruin", "artefato",
        triggers=["apos_ataque_monstro", "acerto"],
        choices=[_ch("acerto_69", "Face", "individual", "Acerto de Contas de Ídolo Desgastado", [
            dict(id="dano_cura_san", rotulo="1 dano direto e recupera 2 sanidade", passos=["dano_direto_1", "curar_san_2"]),
            dict(id="horror_cura_vida", rotulo="1 horror direto e recupera 2 vida", passos=["horror_direto_1", "curar_vida_2"]),
        ])],
        externals=[_ext("artefato", "reliquia_abissal", "Ídolo Desgastado", "Conta para #64 e #65")],
    )
    S[70] = _spec("tyrants_of_ruin", "artefato",
        triggers=["acerto"],
        externals=[_ext("artefato", "reliquia_abissal", "Manto Desperto", "+1 em todas as proficiências; Acerto: 1 dano direto + 1 horror direto")],
    )
    S[71] = _spec("tyrants_of_ruin", "encontro",
        triggers=["revelada_do_baralho_de_investigacoes"],
        transitions=[_t("Face", "ao_revelar", "arquivar", 71)],
        externals=[_ext("monstro", "aparecer", "1 Abissal no espaço do investigador", "Mais 1 rota em vizinhança elegível", DEEP_ONE_MONSTERS)],
    )
    S[72] = _spec("tyrants_of_ruin", "desfecho",
        triggers=["acerto", "ambos_epicos_derrotados"],
        transitions=[_t("Face", "ambos_epicos_derrotados", "virar", 72, "Vitória Sangrenta")],
        externals=[_ext("acerto", "redistribuir_dano", "Pai Dagon e Mãe Hidra", "Encerra quando |dano_A - dano_B| <= 1")],
    )
    S[73] = _spec("tyrants_of_ruin", "capitulo",
        triggers=["entrada", "acerto", "perdicao>=12"],
        transitions=[
            _t("Face", "entrada", "aparecer_epico", 74, "Recife do Diabo (se no arquivo; cura se em jogo)"),
            _t("Face", "entrada", "aparecer_epico", 75, "Recife do Diabo (se no arquivo; cura se em jogo)"),
            _t("Face", "entrada", "acrescentar", 72),
            _t("Face", "entrada", "virar", 73),
            _t("Back", "perdicao>=12", "ler_verso", 72, "Eles se Alimentam; Eles se Erguem (derrota)"),
        ],
        citation_exceptions=[dict(target=61, motivo="Texto explícito 'exceto a 61' — mantém #61 ativa no códice")],
        externals=[_ext("acerto", "perdicao_ou_pista", "1 perdição na ficha", "Evitável gastando 1 pista da ficha")],
    )
    S[74] = _spec("tyrants_of_ruin", "epico",
        triggers=["ativacao_epico", "desengajar"],
        epico=_ep("Pai Dagon", "Arauto dos Abissais", 4, 3, -1, 0, 1, 2, "—", True, ["Enorme", "Espreitador", "Elite 3", "Retaliador"],
                  "Atributos: Abissal + Arauto. Espreitador: cada Abissal recupera 2 Vida. Ao desengajar: gera 1 monstro."),
        externals=[_ext("monstro", "curar", "Monstros Abissais", "+2 Vida no Espreitador", DEEP_ONE_MONSTERS)],
    )
    S[75] = _spec("tyrants_of_ruin", "epico",
        triggers=["ativacao_epico", "ao_engajar"],
        epico=_ep("Mãe Hidra", "Arauto dos Abissais", 4, 3, -1, 0, 1, 2, 1, True, ["Perseguidor", "Enorme", "Caçador", "Elite 3"],
                  "Atributos: Abissal + Arauto. Ao engajar: Determinação ou 1 dano + 1 horror."),
    )

    # === A LANTERNA FRIA (#76–#90) ===
    S[76] = _spec("the_pale_lantern", "capitulo",
        triggers=["pistas>=2", "perdicao>=4"],
        choices=[_ch("rota_76", "Back", "grupo", "Escolha um: infiltrar-se no Clube (#77) ou interrogar dirigente (#78)", [
            dict(id="infiltrar", rotulo="Acrescentar #77 (Infiltração)", passos=["acrescentar_77", "acrescentar_84_verso", "arquivar_76"]),
            dict(id="interrogar", rotulo="Acrescentar #78 (Interrogatório)", passos=["acrescentar_78", "acrescentar_84_verso", "arquivar_76"]),
        ])],
        transitions=[
            _t("Face", "pistas>=2", "virar", 76),
            _t("Face", "perdicao>=4", "acrescentar", 84, "Face A Perdida"),
            _t("Face", "perdicao>=4", "arquivar", 76),
            _t("Back", "opcao_infiltrar", "acrescentar", 77, escolha="rota_76"),
            _t("Back", "opcao_interrogar", "acrescentar", 78, escolha="rota_76"),
            _t("Back", "ao_virar", "acrescentar", 84, "Verso Atrás da Máscara"),
            _t("Back", "ao_virar", "arquivar", 76),
        ],
    )
    S[77] = _spec("the_pale_lantern", "capitulo",
        triggers=["encontro_colegio_hall", "acerto"],
        actions=[
            _act("Colégio Hall (encontro)", "$1 = +1 sucesso", "Influência (meta 6+)", "Vira #77", "—"),
            _act("qualquer espaço (Back)", "2 pistas + explosão de portais", "—", "Acrescenta #79 (Face) e #82; arquiva #77", "—"),
        ],
        transitions=[
            _t("Face", "sucesso_6+", "virar", 77),
            _t("Back", "acao_back", "acrescentar", 79, "Face Funcionamento Interno"),
            _t("Back", "acao_back", "acrescentar", 82),
            _t("Back", "acao_back", "arquivar", 77),
        ],
    )
    S[78] = _spec("the_pale_lantern", "capitulo",
        triggers=["encontro_instavel", "declan_derrotado", "acerto"],
        actions=[_act("espaço instável (encontro)", "espalhar perdição + 2 pistas (se passar)", "Observação -1", "Vira #78", "—")],
        transitions=[
            _t("Face", "sucesso", "virar", 78),
            _t("Back", "declan_derrotado", "acrescentar", 79, "Verso Segredos da Sociedade"),
            _t("Back", "declan_derrotado", "acrescentar", 82),
            _t("Back", "declan_derrotado", "arquivar", 78),
        ],
        externals=[_ext("monstro", "aparecer_reservado", "Declan Pearce", "No espaço instável ao virar", [950400])],
    )
    S[79] = _spec("the_pale_lantern", "estado",
        triggers=["defender_face", "encontro_back", "acerto"],
        externals=[_ext("efeito", "modificar_acao", "Face: Defender com Influência · Back: Encontro remove 1 perdição", "Acerto: teste Determinação -1 (Face) ou Observação (Back)")],
    )
    S[80] = _spec("the_pale_lantern", "capitulo",
        actions=[_act("espaço instável", "4 pistas da ficha", "—", "Vira #80", "—")],
        transitions=[
            _t("Face", "acao_4_pistas", "virar", 80),
            _t("Back", "ao_virar", "acrescentar", 81),
            _t("Back", "ao_virar", "arquivar", 80),
        ],
        externals=[_ext("marcador", "distribuir", "5 marcadores (1 azul, 1 verde, 3 brancos)", "1 por vizinhança no espaço com mais perdição")],
    )
    S[81] = _spec("the_pale_lantern", "capitulo",
        triggers=["encontro_marcador", "acerto"],
        actions=[_act("espaço com marcador oculto (encontro)", "ação", "—", "Branco=normal, Verde=até 2 fichas mito p/ pistas, Azul=vira #81", "—")],
        transitions=[
            _t("Face", "marcador_azul", "virar", 81),
            _t("Back", "ao_virar", "acrescentar", 82, "Sem remover #81"),
        ],
        externals=[_ext("monstro", "aparecer", "1 Fera-Lunar", "No espaço do investigador ao virar", MOON_BEAST_MONSTERS)],
    )
    S[82] = _spec("the_pale_lantern", "capitulo",
        actions=[_act("Colégio Hall", "concentração/pistas = +1 sucesso cada", "Observação -1 (meta 4+)", "Vira #82", "—")],
        transitions=[
            _t("Face", "sucesso_4+", "virar", 82),
            _t("Back", "ao_virar", "acrescentar", 90, "Investigador no Colégio Hall recebe"),
            _t("Back", "ao_virar", "aparecer_epico", 89, "No Colégio Hall"),
            _t("Back", "ao_virar", "acrescentar", 83),
            _t("Back", "ao_virar", "arquivar", 82),
        ],
    )
    S[83] = _spec("the_pale_lantern", "capitulo",
        triggers=["epico_derrotado", "pistas_em_#90>=3", "acerto"],
        actions=[
            _act("espaço com Lanterna Fria (Face)", "ação", "Conhecimento -2", "Move 1 pista da ficha para #90", "—"),
            _act("espaço com Lanterna Fria (Back)", "ação", "Conhecimento", "Move 1 pista da ficha para #90", "—"),
        ],
        transitions=[
            _t("Face", "homem_exangue_derrotado", "virar", 83),
            _t("Back", "pistas_em_#90>=3", "ler_verso", 90, "A Máscara Quebrada (vitória)"),
            _t("Back", "acerto", "aparecer_epico", 89, "No espaço instável (+1 perdição na ficha e vira #83)"),
        ],
    )
    S[84] = _spec("the_pale_lantern", "estado",
        triggers=["pistas>=2", "perdicao>=8"],
        transitions=[
            _t("Face", "pistas>=2", "acrescentar", 80),
            _t("Face", "pistas>=2", "virar", 84),
            _t("Face", "perdicao>=8", "acrescentar", 85, "Sem remover #84"),
            _t("Back", "perdicao>=8", "acrescentar", 85),
            _t("Back", "perdicao>=8", "arquivar", 84),
        ],
        citation_exceptions=[dict(target=86, motivo="Verificação condicional: 'se as cartas 85 ou 86 estiverem no códice'")],
        externals=[_ext("ficha", "concentrar", "Todos os investigadores", "Back ao entrar (se #85/#86 inativas): concentra mesmo acima do limite")],
    )
    S[85] = _spec("the_pale_lantern", "capitulo",
        triggers=["entrada", "perdicao>=12"],
        transitions=[
            _t("Face", "perdicao>=12", "virar", 85),
            _t("Back", "ao_virar", "aparecer_epico", 89, "Colégio Hall (ou move ao portador de #90)"),
            _t("Back", "ao_virar", "arquivar", 77, "Se ativa"),
            _t("Back", "ao_virar", "arquivar", 78, "Se ativa"),
            _t("Back", "ao_virar", "arquivar", 79, "Se ativa"),
            _t("Back", "ao_virar", "arquivar", 80, "Se ativa"),
            _t("Back", "ao_virar", "arquivar", 81, "Se ativa"),
            _t("Back", "ao_virar", "arquivar", 82, "Se ativa"),
            _t("Back", "ao_virar", "arquivar", 83, "Se ativa"),
            _t("Back", "ao_virar", "arquivar", 84, "Se ativa"),
            _t("Back", "ao_virar", "arquivar", 90, "Após 4 danos/pista sobre #89"),
            _t("Back", "ao_virar", "acrescentar", 86),
            _t("Back", "ao_virar", "arquivar", 85),
        ],
        externals=[
            _ext("mito", "acrescentar", "2 Perdições", "Ao entrar em #85"),
            _ext("monstro", "derrotar_todos", "Todos os monstros não épicos", "Ao virar #85"),
        ],
    )
    S[86] = _spec("the_pale_lantern", "desfecho",
        triggers=["epico_derrotado", "perdicao>=16", "acerto"],
        transitions=[
            _t("Face", "homem_exangue_derrotado", "virar", 86, "Muitas Almas Perdidas (vitória)"),
            _t("Face", "perdicao>=16", "virar", 86, "Levados (derrota)"),
        ],
        externals=[_ext("acerto", "dano_horror_movimento", "O Homem Exangue (#89)", "1 dano + 1 horror na vizinhança e vai ao instável (evitável gastando 1 pista)")],
    )
    S[87] = _spec("the_pale_lantern", "estado",
        triggers=["entrada", "sucesso_encontro_casa_alta", "acerto", "concentracoes_diferentes>=3"],
        transitions=[
            _t("Face", "acerto_sem_perdicao", "virar", 87),
            _t("Back", "concentracoes_diferentes>=3", "acrescentar", 88),
            _t("Back", "concentracoes_diferentes>=3", "arquivar", 87),
        ],
        externals=[_ext("encontro", "vincular", "Insólita Casa Alta", "975900–976600", list(range(975900, 976700, 100)))],
    )
    S[88] = _spec("the_pale_lantern", "estado",
        triggers=["entrada", "acerto"],
        choices=[_ch("escolha_88", "Face", "grupo", "Escolha de William Bain: aposentar um investigador ou virar #88", [
            dict(id="aposentar", rotulo="Aposentar 1 investigador (outro fica Abençoado ou cura 1/1) e arquivar #88", passos=["aposentar", "abencoado_ou_curar", "arquivar_88"]),
            dict(id="nodens", rotulo="Virar #88 (A Ajuda de Nodens)", passos=["virar_88"]),
        ])],
        externals=[
            _ext("condicao", "receber_opcional", "Abençoado", "Opção aposentar", BLESSED_CURSED),
            _ext("mito", "devolver", "Todas fichas em branco", "Verso/Acerto: paga horrores = fichas nesta carta"),
        ],
    )
    S[89] = _spec("the_pale_lantern", "epico",
        triggers=["ativacao_epico", "ao_causar_dano"],
        epico=_ep("O Homem Exangue", "Aspecto", 4, 4, -2, 0, 2, 2, "—", True, ["Espreitador", "Elite 4", "Enorme"],
                  "Espreitador: +1 perdição aqui e +1 no instável. Após causar dano: 1 horror em você ou 1 dano em outro no espaço."),
    )
    S[90] = _spec("the_pale_lantern", "artefato",
        triggers=["antes_teste", "derrota_portador"],
        actions=[_act("qualquer espaço (portador)", "1 perdição no espaço (1x/fase)", "—", "+2 dados no teste", "—")],
        externals=[
            _ext("mapa", "espaco_instavel", "Espaço do portador", "Substitui o espaço instável normal"),
            _ext("desfecho", "vitoria_ou_luz_moribunda", "A Máscara Quebrada / Luz Moribunda", "Derrota testa Determinação (+1 dado/pista) ou sobe perdição até 8 e arquiva"),
        ],
    )

    # === FILHOS DE ITHAQUA (#91–#105) ===
    S[91] = _spec("ithaquas_children", "capitulo",
        triggers=["entrada", "perdicao>=4"],
        transitions=[
            _t("Face", "entrada", "aparecer_epico", 104, "No espaço instável"),
            _t("Face", "entrada", "virar", 91),
            _t("Back", "ao_virar", "acrescentar", 92),
            _t("Back", "perdicao>=4", "acrescentar", 103),
            _t("Back", "perdicao>=4", "arquivar", 91),
        ],
    )
    S[92] = _spec("ithaquas_children", "capitulo",
        triggers=["wendigo_derrotado"],
        actions=[_act("qualquer espaço", "pega X pistas da ficha", "—", "Causa 2X danos ao Wendigo (#104)", "—")],
        transitions=[
            _t("Face", "wendigo_derrotado", "virar", 92),
            _t("Back", "ao_virar", "acrescentar", 93, "Sorteia 2 dentre #93–#95"),
            _t("Back", "ao_virar", "acrescentar", 94, "Sorteia 2 dentre #93–#95"),
            _t("Back", "ao_virar", "acrescentar", 95, "Sorteia 2 dentre #93–#95"),
            _t("Back", "ao_virar", "arquivar", 92),
        ],
        externals=[_ext("especial", "receber", "Inuksuk", "Entregue a 1 investigador", [62308])],
    )
    S[93] = _spec("ithaquas_children", "capitulo",
        triggers=["servo_derrotado", "verdes>=3"],
        choices=[_ch("escolha_93", "Back", "grupo", "Escolha um destino após 3 marcadores verdes", [
            dict(id="c99", rotulo="Acrescentar #99 (Derrotando Ithaqua)", passos=["acrescentar_99"]),
            dict(id="c96", rotulo="Acrescentar #96 (se houver marcador azul na ficha)", condicao="azuis_ficha>0", passos=["acrescentar_96"]),
            dict(id="c98", rotulo="Acrescentar #98 (se houver marcador branco na ficha)", condicao="brancos_ficha>0", passos=["acrescentar_98"]),
        ])],
        transitions=[
            _t("Face", "verdes>=3", "arquivar", 94, "PT diz 'ao códice' = arquivo"),
            _t("Face", "verdes>=3", "arquivar", 95, "PT diz 'ao códice' = arquivo"),
            _t("Face", "verdes>=3", "virar", 93),
            _t("Back", "opcao_99", "acrescentar", 99, escolha="escolha_93"),
            _t("Back", "opcao_96", "acrescentar", 96, escolha="escolha_93"),
            _t("Back", "opcao_98", "acrescentar", 98, escolha="escolha_93"),
            _t("Back", "ao_virar", "arquivar", 93),
        ],
        externals=[
            _ext("monstro", "gatilho_derrota", "Monstros Servo / Shantak", "950500 e 951000 têm ambos os atributos", THRALL_MONSTERS),
            _ext("mito", "acrescentar", "1 Em branco por marcador azul/branco movido", "Ao repositório do mito"),
        ],
    )
    S[94] = _spec("ithaquas_children", "capitulo",
        triggers=["encontro_marcador_oculto", "azuis>=3"],
        actions=[_act("qualquer espaço", "1 pista da ficha", "—", "Coloca marcador azul oculto em vizinhança vazia sem marcador", "—")],
        choices=[_ch("escolha_94", "Back", "grupo", "Escolha um destino após 3 marcadores azuis", [
            dict(id="c100", rotulo="Acrescentar #100 (Estilhaçando a Pedra)", passos=["acrescentar_100"]),
            dict(id="c96", rotulo="Acrescentar #96 (se houver marcador verde na ficha)", condicao="verdes_ficha>0", passos=["acrescentar_96"]),
            dict(id="c97", rotulo="Acrescentar #97 (se houver marcador branco na ficha)", condicao="brancos_ficha>0", passos=["acrescentar_97"]),
        ])],
        transitions=[
            _t("Face", "azuis>=3", "arquivar", 93, "PT diz 'ao códice' = arquivo"),
            _t("Face", "azuis>=3", "arquivar", 95, "PT diz 'ao códice' = arquivo"),
            _t("Face", "azuis>=3", "virar", 94),
            _t("Back", "opcao_100", "acrescentar", 100, escolha="escolha_94"),
            _t("Back", "opcao_96", "acrescentar", 96, escolha="escolha_94"),
            _t("Back", "opcao_97", "acrescentar", 97, escolha="escolha_94"),
            _t("Back", "ao_virar", "arquivar", 94),
        ],
        externals=[_ext("mito", "acrescentar", "1 Em branco por marcador branco/verde movido", "Ao repositório do mito")],
    )
    S[95] = _spec("ithaquas_children", "capitulo",
        triggers=["brancos_3_cidades"],
        actions=[_act("vizinhança sem marcador branco", "1 pista (se passar)", "Conhecimento -1", "Coloca marcador branco revelado no espaço", "—")],
        choices=[_ch("escolha_95", "Back", "grupo", "Escolha um destino após 1 branco em Innsmouth, Kingsport e Arkham", [
            dict(id="c101", rotulo="Acrescentar #101 (Protegendo o Vale)", passos=["acrescentar_101"]),
            dict(id="c97", rotulo="Acrescentar #97 (se houver marcador azul na ficha)", condicao="azuis_ficha>0", passos=["acrescentar_97"]),
            dict(id="c98", rotulo="Acrescentar #98 (se houver marcador verde na ficha)", condicao="verdes_ficha>0", passos=["acrescentar_98"]),
        ])],
        transitions=[
            _t("Face", "brancos_3_cidades", "arquivar", 93, "PT diz 'ao códice' = arquivo"),
            _t("Face", "brancos_3_cidades", "arquivar", 94, "PT diz 'ao códice' = arquivo"),
            _t("Face", "brancos_3_cidades", "virar", 95),
            _t("Back", "opcao_101", "acrescentar", 101, escolha="escolha_95"),
            _t("Back", "opcao_97", "acrescentar", 97, escolha="escolha_95"),
            _t("Back", "opcao_98", "acrescentar", 98, escolha="escolha_95"),
            _t("Back", "ao_virar", "arquivar", 95),
        ],
        externals=[_ext("mito", "acrescentar", "1 Em branco por marcador azul/verde movido", "Ao repositório do mito")],
    )
    S[96] = _spec("ithaquas_children", "desfecho",
        actions=[_act("espaço com marcador revelado", "1 pista ou espalhar terror em outra vizinhança", "Conhecimento +1 (-1/terror)", "Vira marcador para baixo", "—")],
        transitions=[_t("Face", "todos_virados_baixo", "virar", 96, "Vitória")],
    )
    S[97] = _spec("ithaquas_children", "desfecho",
        actions=[_act("espaço sem perdição com marcador revelado", "1 pista ou ficar atrasado", "Determinação -1", "Vira marcador para baixo", "—")],
        transitions=[_t("Face", "todos_virados_baixo", "virar", 97, "Vitória")],
    )
    S[98] = _spec("ithaquas_children", "desfecho",
        actions=[_act("espaço com marcador revelado (encontro)", "1 pista ou +3 perdições", "Conhecimento -1", "Vira marcador para baixo", "—")],
        transitions=[_t("Face", "todos_virados_baixo", "virar", 98, "Vitória")],
    )
    S[99] = _spec("ithaquas_children", "desfecho",
        actions=[
            _act("qualquer espaço", "ação", "—", "Faz aparecer Ithaqua (#105) no espaço", "—"),
            _act("espaço com marcador verde (encontro)", "vira verde + X pistas da ficha", "—", "Causa X danos a Ithaqua", "—"),
        ],
        transitions=[
            _t("Face", "acao_invocar", "aparecer_epico", 105, "No espaço do investigador"),
            _t("Face", "ithaqua_derrotado", "virar", 99, "Vitória"),
        ],
    )
    S[100] = _spec("ithaquas_children", "desfecho",
        triggers=["entrada"],
        actions=[_act("espaço do Coração de Gelo (encontro)", "2 fichas mito (ou até 2 pistas) + 1 dano/horror por perdição", "—", "Vira marcador para baixo", "—")],
        transitions=[_t("Face", "todos_virados_baixo", "virar", 100, "Vitória")],
    )
    S[101] = _spec("ithaquas_children", "desfecho",
        actions=[_act("espaço sem marcador", "descartar 1 feitiço ou 1 pista da ficha", "—", "Coloca marcador branco", "—")],
        transitions=[_t("Face", "cada_vizinhanca_com_branco", "virar", 101, "Vitória")],
    )
    S[102] = _spec("ithaquas_children", "desfecho",
        triggers=["entrada", "ithaqua_derrotado", "perdicao>=15"],
        transitions=[
            _t("Face", "entrada", "aparecer_epico", 105, "No espaço instável (cura 2/inv se em jogo)"),
            *[_t("Face", "entrada", "arquivar", k, "PT diz 'ao códice' = arquivo") for k in range(93, 102)],
            _t("Face", "ithaqua_derrotado", "virar", 102, "Único Jeito (vitória)"),
            _t("Face", "perdicao>=15", "virar", 102, "Demais para Suportar (derrota)"),
        ],
    )
    S[103] = _spec("ithaquas_children", "capitulo",
        triggers=["entrada", "perdicao>=10"],
        transitions=[
            _t("Face", "perdicao>=10_total>=5", "acrescentar", 102, "Convenção: >= 5 pistas/marcadores"),
            _t("Face", "perdicao>=10_total>=5", "arquivar", 103),
            _t("Face", "perdicao>=10_total<5", "virar", 103, "Derrota"),
        ],
        externals=[_ext("mito", "acrescentar", "1 Explosão de portais + 1 Terror", "Ao entrar")],
    )
    S[104] = _spec("ithaquas_children", "epico",
        triggers=["ativacao_epico", "ao_causar_dano"],
        epico=_ep("Wendigo", "Servo Espírito", 4, 2, -1, -2, 1, 2, "—", True, ["Espreitador", "Elite 2", "Alimentar-se", "Retaliador"],
                  "Espreitador: espalha terror na vizinhança."),
    )
    S[105] = _spec("ithaquas_children", "epico",
        triggers=["ativacao_epico", "apos_ataque"],
        epico=_ep("Ithaqua", "Ancião", 8, 4, -3, -1, 3, 2, 2, True, ["Caçador", "Elite 4", "Enorme"],
                  "Elite 4 confirmado (lembrete 'dois' ignorado). Ataque deixa Maculado ou +1 perdição."),
        externals=[_ext("condicao", "aplicar", "Maculado", "Após ataque de Ithaqua", TAINTED_ALL)],
    )

    # === SONHOS DE R'LYEH (#106–#120) ===
    S[106] = _spec("dreams_of_rlyeh", "capitulo",
        triggers=["pistas>=2", "baralho_investigacoes==1"],
        actions=[_act("espaço com marcador branco", "descarta marcador (+1 pista opc.)", "—", "Revela e arquiva 1 do baralho #117–#120; opc. +1 Em branco no mito", "—")],
        transitions=[
            _t("Face", "pistas>=2", "virar", 106),
            _t("Back", "ultima_carta_investigacoes", "acrescentar", 117, "Se for a restante dentre #117–#120"),
            _t("Back", "ultima_carta_investigacoes", "acrescentar", 118, "Se for a restante dentre #117–#120"),
            _t("Back", "ultima_carta_investigacoes", "acrescentar", 119, "Se for a restante dentre #117–#120"),
            _t("Back", "ultima_carta_investigacoes", "acrescentar", 120, "Se for a restante dentre #117–#120"),
            _t("Back", "ultima_carta_investigacoes", "arquivar", 106),
            _t("Back", "ultima_carta_investigacoes", "arquivar", 107),
        ],
    )
    S[107] = _spec("dreams_of_rlyeh", "capitulo",
        triggers=["perdicao_colocada_cenario", "perdicao>=4"],
        actions=[_act("espaço com marcador branco (encontro)", "1 horror direto", "—", "Analisa 1 pista", "—")],
        transitions=[
            _t("Face", "perdicao>=4", "virar", 107),
            _t("Back", "ao_virar", "acrescentar", 117, "1 aleatória dentre #117–#120"),
            _t("Back", "ao_virar", "acrescentar", 118, "1 aleatória dentre #117–#120"),
            _t("Back", "ao_virar", "acrescentar", 119, "1 aleatória dentre #117–#120"),
            _t("Back", "ao_virar", "acrescentar", 120, "1 aleatória dentre #117–#120"),
            _t("Back", "ao_virar", "arquivar", 106, "PT diz 'ao códice' = arquivo"),
            _t("Back", "ao_virar", "arquivar", 107, "PT diz 'ao códice' = arquivo"),
        ],
        externals=[_ext("baralho", "sortear_cidade", "1 de #117–#120", "Descarta 2 pistas da ficha")],
    )
    S[108] = _spec("dreams_of_rlyeh", "capitulo",
        triggers=["pistas>=2"],
        transitions=[
            _t("Face", "pistas>=2", "virar", 108, "Descarta 2 pistas"),
            *[_t("Back", "sorteio_aleatorio", "acrescentar", k, "1 aleatória de #109–#112") for k in range(109, 113)],
            _t("Back", "ao_virar", "arquivar", 108),
        ],
    )
    S[109] = _spec("dreams_of_rlyeh", "desfecho",
        triggers=["pista_para_ficha", "cthulhu_derrotado"],
        actions=[_act("local de ritual", "ação", "—", "Faz aparecer Cthulhu (#40) no espaço", "—")],
        transitions=[
            _t("Face", "acao_invocar", "aparecer_epico", 40, "No local de ritual"),
            _t("Face", "cthulhu_derrotado", "virar", 109, "Vitória"),
        ],
        externals=[_ext("epico", "dano_substituto", "Cthulhu (#40)", "Cada pista para ficha causa 4 danos a Cthulhu", [590934])],
    )
    S[110] = _spec("dreams_of_rlyeh", "desfecho",
        actions=[_act("templo cultista", "X pistas = +X sucessos", "Influência -2 (meta 5+)", "Vira #110 (vitória)", "—")],
        transitions=[_t("Face", "sucesso_5+", "virar", 110, "Vitória")],
    )
    S[111] = _spec("dreams_of_rlyeh", "desfecho",
        actions=[_act("espaço sem perdição", "1 pista da ficha", "—", "Coloca marcador branco", "—")],
        transitions=[_t("Face", "vizinhanca_ritual_completa", "virar", 111, "Vitória")],
    )
    S[112] = _spec("dreams_of_rlyeh", "desfecho",
        triggers=["acerto"],
        actions=[_act("templo cultista", "2 pistas + devolve fichas ao mito", "—", "Coloca bomba (marcador oculto)", "—")],
        transitions=[_t("Face", "acerto_com_bomba", "virar", 112, "Vitória")],
    )
    for num, cid, city_card, cost, skill, extra in [
        (113, 39, 117, "2 horrores diretos", "Conhecimento", "Entrada única: faz aparecer #39 na Ponta do Falcão"),
        (114, None, 118, "1 concentração", "Determinação", "Defender 2+ = 1 horror ou descarta concentração; Acerto: +1 perdição no ritual"),
        (115, None, 119, "2 danos diretos", "Força", "Entrada única: troca 1 Em branco → 1 Monstro no mito; Acerto: 1 monstro no templo"),
        (116, 75, 120, "1 dano direto + 1 horror direto", "Determinação", "Entrada única: faz aparecer #75 no Farol da Ponta Norte"),
    ]:
        ts = [_t("Face", "perdicao>=10", "virar", num),
              _t("Back", "deter_fim_sucesso", "virar", num, "Move 1 perdição para #" + str(city_card) + " (não reaplica entrada)")]
        if cid:
            ts.append(_t("Face", "entrada_inicial", "aparecer_epico", cid, "Apenas na 1ª entrada"))
        ts.append(_t("Back", "deter_fim_comparar", "comparar_perdicao", city_card))
        S[num] = _spec("dreams_of_rlyeh", "desfecho",
            triggers=["entrada_inicial", "perdicao>=10"],
            transitions=ts,
            choices=[_ch(f"deter_{num}", "Back", "individual", f"Tentar deter o fim (custo: {cost}, teste {skill} > perdição em #{city_card})", [
                dict(id="tentar", rotulo=f"Pagar {cost} e testar {skill}", passos=["deter_fim"]),
                dict(id="nao_tentar", rotulo="Não tentar (derrota)", passos=["derrota"]),
            ])],
            externals=[_ext("desfecho", "conter_ou_derrota", f"Perdição em #{city_card}", extra)],
        )
    for num, c_next, city, tiles, doom_sp, mon_sp, red_sp, blue_sp in [
        (117, 113, "Innsmouth", "Vila + Costa de Innsmouth", "Ponta do Falcão", "Cadeia de Innsmouth", "Ordem Esotérica de Dagon", "Hospedaria Gilman"),
        (118, 114, "Kingsport", "Kingsport Central + Porto", "Hospital Congregacional", "O Corda e Âncora", "Farol da Ponta Norte", "Colégio Hall"),
        (119, 115, "Innsmouth", "Vila + Costa de Innsmouth", "Ordem Esotérica de Dagon", "Hospedaria Gilman", "Refinaria Marsh", "Cadeia de Innsmouth"),
        (120, 116, "Kingsport", "Kingsport Central + Porto", "Farol da Ponta Norte", "Colégio Hall", "Hospital Congregacional", "Lar de São Erasmo"),
    ]:
        S[num] = _spec("dreams_of_rlyeh", "transicao",
            triggers=["entrada", "perdicao>=7"],
            transitions=[
                _t("Face", "entrada", "virar", num),
                _t("Back", "ao_virar", "acrescentar", 108),
                _t("Back", "perdicao>=7", "acrescentar", c_next, "Sem remover #" + str(num)),
            ],
            externals=[
                _ext("mapa", "adicionar_pecas", tiles, f"Templo={red_sp}, Ritual={blue_sp}, Perdição={doom_sp}, Monstro={mon_sp}"),
                _ext("baralho", "embaralhar_reservados", f"8 eventos reservados de {city}", "Mescla descarte + reservados no baralho de eventos existente"),
            ],
        )

    # === OBRIGADOS A SERVIR (#121–#134) ===
    S[121] = _spec("bound_to_serve", "capitulo",
        triggers=["pista_recebida", "pistas_em_#121>=2", "perdicao>=3"],
        transitions=[
            _t("Face", "pistas_em_#121>=2", "virar", 121),
            _t("Face", "perdicao>=3", "acrescentar", 124, "Sem remover #121"),
            _t("Back", "ao_virar", "acrescentar", 122),
            *[_t("Back", "ao_virar", "separar", k, "1 aleatória oculta sob #122") for k in range(131, 135)],
            _t("Back", "perdicao>=3", "acrescentar", 124),
            _t("Back", "perdicao>=3", "arquivar", 121),
        ],
        externals=[_ext("monstro", "colocar_fundo", "Monstros da Loja", "Ao desviar pista para #121", LODGE_MONSTERS)],
    )
    S[122] = _spec("bound_to_serve", "capitulo",
        triggers=["acerto"],
        actions=[_act("Loja do Crepúsculo Prateado", "ação", "—", "Vira #122 e revela Apelo à Loja (#131–#134)", "—")],
        transitions=[
            _t("Back", "ao_virar", "acrescentar", 131, "Revela a carta oculta sob #122"),
            _t("Back", "ao_virar", "acrescentar", 132, "Revela a carta oculta sob #122"),
            _t("Back", "ao_virar", "acrescentar", 133, "Revela a carta oculta sob #122"),
            _t("Back", "ao_virar", "acrescentar", 134, "Revela a carta oculta sob #122"),
            _t("Back", "ao_virar", "arquivar", 122),
        ],
        externals=[_ext("carta_oculta", "revelar", "Carta sob #122 (#131–#134)", "Depende do nº de pistas na ficha")],
    )
    S[123] = _spec("bound_to_serve", "capitulo",
        choices=[_ch("sacrificio_123", "Face", "individual", "Um Novo Acordo: gaste 1 pista da ficha e escolha um sacrifício", [
            dict(id="azul", rotulo="4 danos + 4 horrores → marcador azul", passos=["dano_4_horror_4", "mover_azul"]),
            dict(id="vermelho", rotulo="Descartar 1 talento ou 2 feitiços → marcador vermelho", passos=["descartar_talento_ou_feiticos", "mover_vermelho"]),
            dict(id="verde", rotulo="Descartar itens total >= $5 → marcador verde", passos=["descartar_itens_5", "mover_verde"]),
        ])],
        actions=[
            _act("espaço com marcador (Face)", "1 pista da ficha", "—", "Move marcador para ficha conforme escolha", "—"),
            _act("espaço com marcador oculto (Back)", "ação", "Conhecimento", "Move marcador para ficha; 1 Espírito ou 1 pista", "—"),
        ],
        transitions=[
            _t("Face", "terceiro_marcador", "virar", 128, "Se #128 ativa"),
            _t("Face", "terceiro_marcador", "virar", 129, "Se #129 ativa"),
            _t("Back", "tres_cores_ficha", "virar", 130),
        ],
        externals=[_ext("monstro", "aparecer", "1 Espírito", "Back: se não gastar 1 pista", SPIRIT_MONSTERS)],
    )
    S[124] = _spec("bound_to_serve", "capitulo",
        triggers=["entrada", "apos_encontro_rua", "perdicao>=6", "perdicao>=9"],
        transitions=[
            _t("Face", "perdicao>=6", "virar", 124),
            _t("Back", "perdicao>=9", "acrescentar", 125),
            _t("Back", "perdicao>=9", "arquivar", 124),
        ],
        externals=[_ext("marcador", "distribuir", "Marcadores brancos", "Em cada rua adjacente a Monte French")],
    )
    S[125] = _spec("bound_to_serve", "capitulo",
        triggers=["entrada", "perdicao>=13"],
        transitions=[
            _t("Face", "entrada", "virar", 122, "Se #122 ativa (descarta metade das pistas)"),
            _t("Face", "entrada", "acrescentar", 127, "Todos Juntos se #130 ativa; Sozinhos caso contrário"),
            _t("Face", "entrada", "arquivar", 121, "Se ativa"),
            _t("Face", "entrada", "arquivar", 122, "Se ativa"),
            _t("Face", "entrada", "arquivar", 123, "Se ativa"),
            _t("Face", "entrada", "acrescentar", 126),
            _t("Face", "perdicao>=13", "virar", 125, "Derrota"),
        ],
        citation_exceptions=[dict(target=130, motivo="Verificação condicional: 'se a carta 130 estiver no códice' escolhe lado de #127")],
        externals=[_ext("monstro", "embaralhar_reservados", "Monstros da Loja", "Se #121 ativa (+2 perdições)", LODGE_MONSTERS)],
    )
    S[126] = _spec("bound_to_serve", "desfecho",
        triggers=["entrada", "pistas_em_#126>=5"],
        actions=[_act("A Casa da Bruxa", "1 dano + 1 horror por pista movida", "Conhecimento -1", "Move até N pistas da ficha para #126", "—")],
        transitions=[_t("Face", "pistas_em_#126>=5", "virar", 126, "Vitória (devora quem está n'A Casa da Bruxa)")],
        externals=[_ext("mapa", "espaco_instavel", "A Casa da Bruxa", "Substitui o espaço instável normal")],
    )
    S[127] = _spec("bound_to_serve", "estado",
        triggers=["compra_marcador_branco", "repositorio_vazio"],
        transitions=[_t("Back", "repositorio_vazio", "arquivar", 127)],
        externals=[_ext("mito", "acrescentar", "5 marcadores brancos", "Face: ação extra. Back: 1 dano + 1 horror/marcador no espaço")],
    )
    S[128] = _spec("bound_to_serve", "alianca",
        triggers=["entrada", "acerto"],
        transitions=[_t("Face", "se_#125_inativa", "acrescentar", 123, "Face Um Novo Acordo")],
        citation_exceptions=[dict(target=125, motivo="Verificação condicional: 'se a carta 125 não estiver no códice'")],
        externals=[
            _ext("monstro", "aparecer_e_embaralhar", "Monstros da Loja", "2 em jogo + resto no baralho; Acerto: +1 perdição/Loja e +1 Loja", LODGE_MONSTERS),
            _ext("mito", "acrescentar", "1 Monstro + 1 Perdição", "Ao repositório do mito"),
            _ext("marcador", "colocar", "3 marcadores (V, A, Vd)", "N'A Casa da Bruxa se #125 inativa"),
        ],
    )
    S[129] = _spec("bound_to_serve", "alianca",
        triggers=["entrada", "acerto"],
        transitions=[_t("Face", "se_#125_inativa", "acrescentar", 123, "Face Um Novo Acordo")],
        citation_exceptions=[dict(target=125, motivo="Verificação condicional: 'se a carta 125 não estiver no códice'")],
        externals=[
            _ext("monstro", "embaralhar_reservados", "3 Monstros da Loja", "No baralho; Acerto: +1 perdição no instável ou +1 Loja", LODGE_MONSTERS),
            _ext("marcador", "colocar", "3 marcadores (V, A, Vd)", "N'A Casa da Bruxa se #125 inativa"),
        ],
    )
    S[130] = _spec("bound_to_serve", "alianca",
        triggers=["entrada", "acerto"],
        transitions=[_t("Face", "se_#125_inativa", "acrescentar", 123, "Verso Destrua os Selos")],
        citation_exceptions=[dict(target=125, motivo="Verificação condicional: 'se a carta 125 não estiver no códice'")],
        externals=[
            _ext("monstro", "devolver_caixa", "Monstros da Loja", "Remove todos do tabuleiro e baralho", LODGE_MONSTERS),
            _ext("especial", "receber", "Intendente da Ordem", "Entregue a 1 investigador", [90800]),
            _ext("marcador", "distribuir", "6 marcadores ocultos (2V, 2A, 2Vd)", "Praça, Ilha, Cemitério, Bayfriar, Morro do Carrasco, Sociedade Histórica"),
        ],
    )
    for num, bands in [
        (131, [("0", 128, "explosão"), ("1-2", 129, "explosão + 1 pista"), ("3", 129, "1 pista"), ("4+", 130, "2 pistas")]),
        (132, [("0-2", 128, "—"), ("3-4", 129, "1 pista"), ("5", 130, "2 pistas + 1 feitiço"), ("6+", 130, "3 pistas + 2 feitiços")]),
        (133, [("0", 128, "1 perdição instável"), ("1-2", 128, "—"), ("3", 129, "1 pista + espalhar perdição"), ("4+", 130, "2 pistas")]),
        (134, [("0-1", 128, "—"), ("2-4", 129, "1 pista"), ("5", 130, "2 pistas + #25"), ("6+", 130, "3 pistas + #25")]),
    ]:
        ts = [_t("Face", "faixa_" + b, "acrescentar", tgt, note) for b, tgt, note in bands]
        if num == 134:
            ts.append(_t("Face", "faixa_5_ou_6+", "acrescentar", 25, "Sondando o Vazio"))
        ts.append(_t("Face", "ao_resolver", "arquivar", num))
        S[num] = _spec("bound_to_serve", "estado", triggers=["revelada_por_#122"], transitions=ts)

    # === O LAMENTO DOS MORTOS (#135–#149) ===
    S[135] = _spec("dead_cry_out", "estado",
        triggers=["compra_ficha_em_branco"],
        externals=[_ext("mapa", "rotacionar", "Caminho Oculto", "Vira e gira sentido horário ao redor d'O Mundo Subterrâneo preservando componentes")],
    )
    S[136] = _spec("dead_cry_out", "estado",
        triggers=["sem_espectadores", "fim_fase_monstros", "acerto"],
        actions=[_act("espaço com espectador", "ação", "—", "Vira espectador para aliado (+1 pista na ficha enquanto na Face)", "—")],
        transitions=[
            _t("Face", "sem_espectadores", "acrescentar", 139),
            _t("Face", "sem_espectadores", "virar", 136),
        ],
        externals=[_ext("baralho", "aliados", "Espectadores (aliados ocultos)", "Monstros tratam espectador mais próximo como presa")],
    )
    S[137] = _spec("dead_cry_out", "capitulo",
        triggers=["perdicao>=3", "perdicao>=9"],
        transitions=[
            _t("Face", "perdicao>=3", "virar", 137),
            _t("Back", "perdicao>=9", "acrescentar", 138),
            _t("Back", "perdicao>=9", "arquivar", 137),
        ],
        externals=[_ext("mito", "acrescentar", "1 Monstro + 1 Em branco", "Ao virar #137 + 1 espectador no instável")],
    )
    S[138] = _spec("dead_cry_out", "desfecho",
        triggers=["entrada", "profeta_derrotado", "profeta_comprado_manchete", "perdicao>=13"],
        transitions=[
            _t("Face", "entrada", "aparecer_epico", 146, "Na Cidade dos Gugs"),
            _t("Face", "profeta_derrotado", "embaralhar_no_topo", 146, "Com 2 primeiras manchetes"),
            _t("Face", "perdicao>=13", "virar", 138, "Derrota"),
        ],
        externals=[_ext("baralho", "manchetes", "O Profeta de Mnar (#146)", "Recicla no topo do baralho de manchetes ao ser derrotado")],
    )
    S[139] = _spec("dead_cry_out", "capitulo",
        triggers=["pistas>=3"],
        transitions=[
            _t("Face", "pistas>=3", "virar", 139),
            _t("Back", "se_profeta_ausente", "aparecer_epico", 145, "No espaço instável"),
            _t("Back", "ao_virar", "acrescentar", 140),
            _t("Back", "ao_virar", "arquivar", 139),
        ],
        externals=[_ext("marcador", "distribuir", "6 marcadores ocultos (2Vd, 2A, 2V)", "Espaço com mais perdição em cada vizinhança de Arkham")],
    )
    S[140] = _spec("dead_cry_out", "capitulo",
        triggers=["dois_cores_reveladas"],
        actions=[_act("local com marcador oculto", "2 pistas da ficha", "—", "Revela marcador; com 2 cores diferentes vira #140", "—")],
        transitions=[
            _t("Back", "vermelho_revelado", "acrescentar", 141),
            _t("Back", "azul_revelado", "acrescentar", 142),
            _t("Back", "verde_revelado", "acrescentar", 143),
            _t("Back", "ao_virar", "arquivar", 140),
        ],
    )
    S[141] = _spec("dead_cry_out", "capitulo",
        actions=[_act("Cidade dos Gugs", "2 pistas (ou 1 se 2 vermelhos)", "Observação", "Vira #141", "—")],
        transitions=[
            _t("Back", "ao_virar", "acrescentar", 144, "Ou 1 espectador no instável se já ativa"),
            _t("Back", "ao_virar", "arquivar", 141),
        ],
    )
    S[142] = _spec("dead_cry_out", "capitulo",
        triggers=["entrada", "marcador_azul_para_ficha"],
        transitions=[
            *[_t("Face", "entrada", "embaralhar_no_topo", k, "1 aleatória de #147–#149 (topo se 2 azuis)") for k in range(147, 150)],
            _t("Face", "azul_para_ficha", "virar", 142, "Convenção: gasto coletivo de 1 pista total evita 1/1 em todos"),
            _t("Back", "ao_virar", "acrescentar", 144, "Ou 1 espectador no instável se já ativa"),
            _t("Back", "ao_virar", "arquivar", 142),
        ],
        externals=[_ext("baralho", "embaralhar_no_topo", "Encontros d'O Mundo Subterrâneo", "Insere 1 dentre #147–#149")],
    )
    S[143] = _spec("dead_cry_out", "capitulo",
        triggers=["apos_defender_instavel", "verdes_em_#143>=3"],
        transitions=[
            _t("Face", "verdes>=3", "virar", 143),
            _t("Back", "ao_virar", "acrescentar", 144, "Ou 1 espectador no instável se já ativa"),
            _t("Back", "ao_virar", "arquivar", 143),
        ],
    )
    S[144] = _spec("dead_cry_out", "desfecho",
        triggers=["entrada", "marcadores_cenario>=3"],
        actions=[_act("Caminho Oculto", "2 pistas + 2 fichas do mito", "—", "Coloca marcador branco na ficha", "—")],
        transitions=[_t("Face", "marcadores_cenario>=3", "virar", 144, "Vitória")],
    )
    S[145] = _spec("dead_cry_out", "epico",
        triggers=["ativacao_epico", "desengajar"],
        epico=_ep("Gug Mumificado", "Gug Imortal", 4, 1, -1, -1, 2, 2, "—", False, ["Enorme", "Espreitador", "Elite 1"],
                  "Sem [Espólio]. Espreitador e desengajar: +1 perdição no espaço instável."),
    )
    S[146] = _spec("dead_cry_out", "epico",
        triggers=["ativacao_epico", "desengajar"],
        epico=_ep("O Profeta de Mnar", "Arauto do Gug Imortal", 6, 2, -2, -1, 2, 2, "—", False, ["Enorme", "Espreitador", "Elite 2"],
                  "Sem [Espólio]. Elite 2 aplica-se ao Profeta (lembrete 'Gug' ignorado). Espreitador: +1 perdição na ficha. Desengajar: 2 fichas mito."),
    )
    for num, space in [(147, "Cidade dos Gugs"), (148, "Criptas de Zin"), (149, "Vale de Pnath")]:
        S[num] = _spec("dead_cry_out", "encontro",
            triggers=["encontro_mundo_subterraneo"],
            transitions=[_t("Face", "encontro_" + space, "arquivar", num, "Move marcador azul para a ficha")],
            externals=[_ext("baralho", "devolver", "Encontros d'O Mundo Subterrâneo", f"Filactério está em {space}")],
        )

    # === A CHAVE E O PORTAL (#150–#165) ===
    S[150] = _spec("key_and_the_gate", "capitulo",
        triggers=["perdicao>=4", "perdicao>=8"],
        transitions=[
            _t("Face", "perdicao>=4", "virar", 150),
            _t("Back", "perdicao>=8", "acrescentar", 156, "Sem remover #150"),
        ],
        externals=[_ext("condicao", "aplicar_opcional", "Fatigado", "Back: Determinação ou +1 perdição / Fatigado", DRIVEN_FATIGUED)],
    )
    S[151] = _spec("key_and_the_gate", "capitulo",
        actions=[_act("A Inominável", "2 horrores (-1/pista na ficha)", "—", "Vira #151", "—")],
        transitions=[
            _t("Face", "acao_inominavel", "virar", 151),
            *[_t("Back", "ao_virar", "embaralhar_no_topo", k, "Topo oculto do bairro correspondente") for k in range(161, 166)],
            _t("Back", "ao_virar", "acrescentar", 152),
            _t("Back", "ao_virar", "arquivar", 151),
        ],
        externals=[_ext("marcador", "distribuir", "5 marcadores brancos", "Área central de cada vizinhança de Arkham")],
    )
    S[152] = _spec("key_and_the_gate", "capitulo",
        triggers=["antigo_encontrado", "brancos>=1", "brancos>=3", "brancos>=5"],
        transitions=[
            _t("Face", "brancos>=1", "acrescentar", 157),
            _t("Face", "brancos>=3", "acrescentar", 153),
            _t("Face", "brancos>=5", "virar", 152),
            _t("Back", "ao_virar", "arquivar", 152),
        ],
        externals=[_ext("mito", "substituir", "1 Perdição → 1 Em branco", "Ao virar #152")],
    )
    S[153] = _spec("key_and_the_gate", "capitulo",
        triggers=["entrada", "revelar_marcador"],
        actions=[_act("local d'O Mundo Subterrâneo com marcador", "2 danos ou 1 pista da ficha", "—", "Vermelho=descarta; Verde=acrescenta #154 e arquiva #153", "—")],
        transitions=[
            _t("Face", "entrada", "virar", 153),
            _t("Back", "marcador_verde", "acrescentar", 154),
            _t("Back", "marcador_verde", "arquivar", 153),
        ],
        externals=[
            _ext("mapa", "adicionar_pecas", "O Mundo Subterrâneo + Portal Decrépito", "Ligado a Monte French; +1 perdição em cada espaço; 1 monstro em Cidade dos Gugs"),
            _ext("baralho", "eventos_subterraneo", "4 eventos reservados d'O Mundo Subterrâneo", "Remove 4 do topo; embaralha 2 e descarta 2"),
            _ext("marcador", "distribuir", "3 marcadores ocultos (2 vermelhos, 1 verde)", "1 em cada local d'O Mundo Subterrâneo"),
        ],
    )
    S[154] = _spec("key_and_the_gate", "desfecho",
        triggers=["entrada", "pistas_em_#154>=4"],
        actions=[_act("espaço instável", "ação", "Conhecimento -1", "Move 1 pista da ficha para #154 por sucesso", "Sofre 2 horrores")],
        transitions=[
            _t("Face", "entrada", "acrescentar", 155),
            _t("Face", "pistas_em_#154>=4", "virar", 154, "Vitória coletiva"),
        ],
    )
    S[155] = _spec("key_and_the_gate", "desfecho",
        triggers=["acerto_por_ultimo"],
        actions=[_act("qualquer espaço", "1 pista da ficha", "—", "Recebe Pacto Obscuro (permite múltiplos)", "—")],
        transitions=[_t("Face", "total_pactos>=4_no_acerto", "virar", 155, "Vitória dos portadores de Pacto Obscuro")],
        externals=[_ext("condicao", "receber_acumulativo", "Pacto Obscuro", "Exceção explícita à regra de duplicidade", DARK_PACTS_BASE)],
    )
    S[156] = _spec("key_and_the_gate", "desfecho",
        triggers=["entrada", "perdicao>=13"],
        transitions=[_t("Face", "perdicao>=13", "virar", 156, "Derrota")],
        externals=[_ext("condicao", "aplicar_opcional", "Amaldiçoado", "Determinação -1 ou +2 perdições / Amaldiçoado", BLESSED_CURSED)],
    )
    S[157] = _spec("key_and_the_gate", "capitulo",
        triggers=["entrada", "investigador_derrotado"],
        transitions=[
            _t("Face", "1_a_3_investigadores", "acrescentar", 158, "Ao líder"),
            _t("Face", "4+_investigadores", "acrescentar", 159, "Ao líder"),
            _t("Face", "investigador_derrotado", "virar", 157),
            _t("Back", "ao_virar", "acrescentar", 160, "Lado aleatório"),
            _t("Back", "ao_virar", "arquivar", 157),
        ],
        externals=[_ext("investigador", "converter", "Ficha do investigador derrotado", "Sob #160; marcador vai ao espaço instável")],
    )
    S[158] = _spec("key_and_the_gate", "estado",
        triggers=["acao_analisar_ou_atacar_face", "acao_concentrar_ou_defender_back", "acerto"],
        externals=[_ext("investigador", "passar_carta", "Mais próximo do espaço instável", "Acerto move perdições ao espaço e vira")],
    )
    S[159] = _spec("key_and_the_gate", "estado",
        triggers=["acao_defender_concentrar_componentes_face", "acao_analisar_atacar_coletar_back", "acerto"],
        externals=[_ext("investigador", "passar_carta", "Mais próximo do espaço instável", "Acerto move perdições ao espaço e vira")],
    )
    S[160] = _spec("key_and_the_gate", "estado",
        triggers=["acerto"],
        externals=[_ext("investigador", "desgarrado", "Marcador sob #160", "Acerto rola 1d6, move ao instável e vira (Face: 1-3/4-5/6; Back: 1/2-4/5-6)")],
    )
    for num, zone in [
        (161, "Zona Leste"), (162, "Monte French"), (163, "Distrito Comercial"),
        (164, "Ribeira"), (165, "Cidade Alta"),
    ]:
        extra_note = "Delegacia de Polícia permite escolher Determinação ou Influência (convenção #161)." if num == 161 else ""
        S[num] = _spec("key_and_the_gate", "encontro",
            triggers=["encontro_" + zone],
            transitions=[_t("Face", "apos_encontro", "arquivar", num, "Encontra um Antigo")],
            externals=[_ext("baralho", "devolver", f"Vizinhança {zone}", extra_note)],
        )

    return S


SPECS = build_specs()


def validate(cards):
    """Valida cobertura 1..165, 100% das citações e todos os CardIDs externos."""
    assert set(SPECS) == set(range(1, 166)), f"Cobertura incompleta: {sorted(set(range(1,166)) ^ set(SPECS))}"
    archive = {c["number"]: c for c in cards.values() if "number" in c}
    ids = set(map(int, cards))
    for num, spec in sorted(SPECS.items()):
        c = archive[num]
        declared = {(t["side"], t["alvo"]) for t in spec["transitions"]}
        exceptions = {x["target"] for x in spec["citation_exceptions"]}
        for cit in c.get("citations", []):
            key = (cit["side"], cit["target"])
            if key not in declared and cit["target"] not in exceptions:
                # Permitir quando a mesma carta tem transição documentada no mesmo lado para alvo
                raise ValueError(
                    f"Citação sem transição em #{num}: {cit['side']} -> #{cit['target']} ({cit['context'][:80]})"
                )
        for ext in spec["externals"]:
            for cid in ext.get("card_ids", []):
                if cid not in ids:
                    raise ValueError(f"CardID externo inexistente em #{num}: {cid}")
    return True


def graphs():
    """Agrupa as cartas do códice em grafos por cenário + global."""
    out = defaultdict(lambda: {"cartas": [], "arestas": []})
    for num in sorted(SPECS):
        spec = SPECS[num]
        sc = spec["scenario"]
        out[sc]["cartas"].append(num)
        for t in spec["transitions"]:
            out[sc]["arestas"].append(dict(de=num, **t))
    return dict(out)


def external_index():
    """Lista plana de todas as influências externas para consulta e SQLite."""
    rows = []
    for num in sorted(SPECS):
        spec = SPECS[num]
        for idx, ext in enumerate(spec["externals"], 1):
            rows.append(dict(number=num, scenario=spec["scenario"], position=idx, **ext))
    return rows


def monster_profiles(cards):
    """Exporta todos os 92 monstros com atributos revisados (Marco 5 + Etapa 3)."""
    out = {}
    for k, c in sorted(cards.items(), key=lambda kv: int(kv[0])):
        if c["kind"] != "monstro":
            continue
        tts = int(k)
        face = c["sides"]["Face"]["text"]
        back = c["sides"]["Back"]["text"]
        flines = [l.strip() for l in face.splitlines() if l.strip()]
        blines = [l.strip() for l in back.splitlines() if l.strip()]
        mov = "—"
        for l in blines:
            m = re.match(r"Movimento\s+(.+)$", l)
            if m:
                mov = m.group(1).strip()
                break
        m_stat = re.search(
            r"Vida\s+([0-9+]+)\s+·\s+Dano\s+(\d+|—)\s+·\s+Horror\s+(\d+|—)\s+·\s+"
            r"Ataque\s+(\S+)\s+·\s+Modificador de ataque\s+([+\-−]?\d+|—)\s+·\s+"
            r"Evasão\s+(\S+)\s+·\s+Modificador de evasão\s+([+\-−]?\d+|—)",
            face,
        )
        m_prey = re.search(r"(maior|menor|mais)\s+(?:\[([^\]]+)\]|([^\s.]+))", back, re.I)
        sub = (c.get("monster") or {}).get("subtype") or (flines[1].replace("Monstro — ", "") if len(flines) > 1 else "")
        out[str(tts)] = dict(
            tts=tts,
            nome=c["name"],
            subtipo=sub,
            movimento=mov,
            espolio="[Espólio]" in face,
            vida=m_stat.group(1) if m_stat else None,
            dano=int(m_stat.group(2)) if (m_stat and m_stat.group(2).isdigit()) else None,
            horror=int(m_stat.group(3)) if (m_stat and m_stat.group(3).isdigit()) else None,
            ataque_prof=m_stat.group(4) if m_stat else None,
            ataque_mod=int(m_stat.group(5).replace("−", "-")) if (m_stat and m_stat.group(5) != "—") else None,
            evasao_prof=m_stat.group(6) if m_stat else None,
            evasao_mod=int(m_stat.group(7).replace("−", "-")) if (m_stat and m_stat.group(7) != "—") else None,
            presa=(m_prey.group(0).strip() if m_prey else None),
            keywords=sorted({
                kw for kw in ("Caçador", "Patrulheiro", "Espreitador", "Elusivo", "Enorme",
                              "Retaliador", "Observador", "Alimentar-se", "Incansável",
                              "Perseguidor", "Encoberto", "Elite")
                if kw.lower() in (face + "\n" + back).lower()
            }),
            face=face,
            back=back,
        )
    assert len(out) == 92, len(out)
    return out


def export_codex_bundle(cards):
    validate(cards)
    return dict(
        versao=4,
        total_cartas=len(SPECS),
        regras={str(k): v for k, v in sorted(SPECS.items())},
        grafos=graphs(),
        externos=external_index(),
        monstros=monster_profiles(cards),
    )
