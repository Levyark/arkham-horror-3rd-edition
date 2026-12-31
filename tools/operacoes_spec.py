"""Compilador Universal de IR Canônico, Códice por Lado e Matriz de Interações (v11).

Fonte única e pura que unifica os 5 motores de Arkham Horror 3ª Edição:
- Catálogo fechado de operações atômicas canônicas (`OPERACOES_CANONICAS`).
- Barramento canônico de eventos cobrindo 100% das 64/64 janelas de habilidades.
- Códice executável por carta e por lado (`Face` e `Back`) para todas as 165 cartas
  (#1–#165), incluindo `ao_entrar_ou_virar`, `gatilhos_estado`, `escolhas` (17),
  `acoes` (55), `epico` (12), `side` em 100% dos externals/actions e `proxima_carta_tts`.
- Mapeamentos fechados sem lacunas:
  * 95/95 nomes de passo dos 13 arquivos Lua de cenário do códice
  * 55/55 passos simbólicos das 17 escolhas do códice
  * 77/77 tipos de efeito + 25/25 tipos de custo das 377 habilidades
  * 14/14 efeitos de espreitador + 42/42 tipos de condição + 40/40 tipos de manchete
  * 28/28 tipos de encontros/eventos/anomalias/terror
  * Pools de CardIDs para todas as famílias de condição (Maculado, Procurado, Pacto, etc.)
- Extração automática de modificadores passivos globais (habilidades + condições + manchetes).

Garantia `_check_clean`: zero `None` e zero `float` em toda saída exportada.
"""

import re

# ==================== 1. CATÁLOGO FECHADO DE OPERAÇÕES CANÔNICAS ====================

OPERACOES_CANONICAS = {
    # Códice (6)
    "colocar_carta_codice": {
        "id": "colocar_carta_codice",
        "categoria": "codice",
        "descricao": "Acrescenta uma carta do arquivo do códice em jogo (normalmente na área do códice).",
        "eventos_em_cadeia": ["alterar_codice"],
    },
    "virar_carta_codice": {
        "id": "virar_carta_codice",
        "categoria": "codice",
        "descricao": "Vira uma carta de códice ativa entre Face e Back.",
        "eventos_em_cadeia": ["alterar_codice"],
    },
    "arquivar_carta_codice": {
        "id": "arquivar_carta_codice",
        "categoria": "codice",
        "descricao": "Remove uma carta do códice de jogo e a devolve ao arquivo.",
        "eventos_em_cadeia": ["alterar_codice"],
    },
    "embaralhar_carta_baralho": {
        "id": "embaralhar_carta_baralho",
        "categoria": "codice",
        "descricao": "Embaralha uma carta do arquivo junto ao topo ou fundo de um baralho de vizinhança/eventos/monstros.",
        "eventos_em_cadeia": ["alterar_codice"],
    },
    "anexar_carta_codice": {
        "id": "anexar_carta_codice",
        "categoria": "codice",
        "descricao": "Anexa uma carta de códice a uma vizinhança ou carta de cenário.",
        "eventos_em_cadeia": ["alterar_codice"],
    },
    "ler_verso_codice": {
        "id": "ler_verso_codice",
        "categoria": "codice",
        "descricao": "Instrui a ler/resolver imediatamente o verso de uma carta de códice.",
        "eventos_em_cadeia": ["alterar_codice"],
    },
    # Cartas & Condições (8)
    "entregar_carta": {
        "id": "entregar_carta",
        "categoria": "cartas",
        "descricao": "Entrega uma carta específica (por CardID ou nome) a um investigador ou ao líder.",
        "eventos_em_cadeia": ["receber_carta"],
    },
    "comprar_carta": {
        "id": "comprar_carta",
        "categoria": "cartas",
        "descricao": "Compra uma carta de um baralho (item, feitiço, aliado, especial, encontro).",
        "eventos_em_cadeia": ["receber_carta"],
    },
    "descartar_carta": {
        "id": "descartar_carta",
        "categoria": "cartas",
        "descricao": "Descarta uma carta do investigador, vitrine ou baralho.",
        "eventos_em_cadeia": ["descartar_carta"],
    },
    "virar_carta": {
        "id": "virar_carta",
        "categoria": "cartas",
        "descricao": "Vira uma carta de investigador/bem/condição entre Face e Back.",
        "eventos_em_cadeia": [],
    },
    "associar_carta": {
        "id": "associar_carta",
        "categoria": "cartas",
        "descricao": "Associa/guarda uma carta ou ficha sob outra carta.",
        "eventos_em_cadeia": [],
    },
    "retornar_carta_associada": {
        "id": "retornar_carta_associada",
        "categoria": "cartas",
        "descricao": "Retorna uma carta associada para a área do investigador ou origem.",
        "eventos_em_cadeia": ["receber_carta"],
    },
    "receber_condicao": {
        "id": "receber_condicao",
        "categoria": "cartas",
        "descricao": "Concede uma carta de condição (Abençoado, Amaldiçoado, Procurado, Maculado, Pacto Obscuro, etc.).",
        "eventos_em_cadeia": ["receber_condicao", "receber_carta"],
    },
    "descartar_condicao": {
        "id": "descartar_condicao",
        "categoria": "cartas",
        "descricao": "Remove e descarta uma condição ativa.",
        "eventos_em_cadeia": ["descartar_carta"],
    },
    # Monstros & Combate (11)
    "spawn_monstro": {
        "id": "spawn_monstro",
        "categoria": "monstros",
        "descricao": "Faz aparecer um monstro (do baralho, fundo ou reservado) no mapa ou engajado.",
        "eventos_em_cadeia": ["surgir_monstro"],
    },
    "spawn_epico": {
        "id": "spawn_epico",
        "categoria": "monstros",
        "descricao": "Faz aparecer um monstro épico do arquivo do códice em jogo.",
        "eventos_em_cadeia": ["surgir_monstro", "alterar_codice"],
    },
    "mover_monstro": {
        "id": "mover_monstro",
        "categoria": "monstros",
        "descricao": "Move um monstro no grafo do cenário (menor rota ou destino direto).",
        "eventos_em_cadeia": [],
    },
    "engajar_monstro": {
        "id": "engajar_monstro",
        "categoria": "monstros",
        "descricao": "Engaja um monstro a um investigador.",
        "eventos_em_cadeia": ["engajar_monstro"],
    },
    "desengajar_monstro": {
        "id": "desengajar_monstro",
        "categoria": "monstros",
        "descricao": "Desengaja um monstro de um investigador.",
        "eventos_em_cadeia": ["desengajar"],
    },
    "exaurir_monstro": {
        "id": "exaurir_monstro",
        "categoria": "monstros",
        "descricao": "Exaure um monstro (bloqueado se Enorme ou Implacável).",
        "eventos_em_cadeia": [],
    },
    "causar_dano_monstro": {
        "id": "causar_dano_monstro",
        "categoria": "monstros",
        "descricao": "Aplica dano a um monstro e verifica derrota.",
        "eventos_em_cadeia": ["causar_dano_monstro"],
    },
    "curar_monstro": {
        "id": "curar_monstro",
        "categoria": "monstros",
        "descricao": "Remove dano de um ou todos os monstros.",
        "eventos_em_cadeia": [],
    },
    "derrotar_monstro": {
        "id": "derrotar_monstro",
        "categoria": "monstros",
        "descricao": "Derrota um monstro e aciona espólio e efeitos pós-derrota.",
        "eventos_em_cadeia": ["derrotar_monstro"],
    },
    "remover_monstro_baralho": {
        "id": "remover_monstro_baralho",
        "categoria": "monstros",
        "descricao": "Devolve/remove monstro do tabuleiro ou baralho de monstros.",
        "eventos_em_cadeia": [],
    },
    "bloquear_ativacao_monstro": {
        "id": "bloquear_ativacao_monstro",
        "categoria": "monstros",
        "descricao": "Impede a ativação de um monstro nesta fase.",
        "eventos_em_cadeia": [],
    },
    # Investigador, Recursos & Vitalidade (13)
    "mover_investigador": {
        "id": "mover_investigador",
        "categoria": "investigador",
        "descricao": "Move um ou mais investigadores pelo mapa ou para espaço específico.",
        "eventos_em_cadeia": ["mover"],
    },
    "alterar_dinheiro": {
        "id": "alterar_dinheiro",
        "categoria": "investigador",
        "descricao": "Adiciona, remove ou zera dinheiro de investigador(es).",
        "eventos_em_cadeia": [],
    },
    "alterar_espolio": {
        "id": "alterar_espolio",
        "categoria": "investigador",
        "descricao": "Adiciona ou gasta fichas de espólio.",
        "eventos_em_cadeia": ["ganhar_espolio"],
    },
    "alterar_pista": {
        "id": "alterar_pista",
        "categoria": "investigador",
        "descricao": "Adiciona, move ou descarta pistas da ficha ou cenário.",
        "eventos_em_cadeia": ["receber_pista"],
    },
    "analisar_pista": {
        "id": "analisar_pista",
        "categoria": "investigador",
        "descricao": "Analisa pista(s), colocando pista(s) da ficha do investigador ou do banco na ficha do cenário.",
        "eventos_em_cadeia": ["apos_analisar"],
    },
    "concentrar": {
        "id": "concentrar",
        "categoria": "investigador",
        "descricao": "Concede ficha(s) de concentração em uma proficiência.",
        "eventos_em_cadeia": ["concentrar"],
    },
    "descartar_concentracao": {
        "id": "descartar_concentracao",
        "categoria": "investigador",
        "descricao": "Consome/descarta ficha(s) de concentração.",
        "eventos_em_cadeia": ["gastar_concentracao"],
    },
    "sofrer_dano_horror": {
        "id": "sofrer_dano_horror",
        "categoria": "investigador",
        "descricao": "Aplica dano e/ou horror (direto ou alocável) a investigador(es)/cartas.",
        "eventos_em_cadeia": ["sofrer_dano", "sofrer_horror"],
    },
    "curar_vida_sanidade": {
        "id": "curar_vida_sanidade",
        "categoria": "investigador",
        "descricao": "Recupera vida e/ou sanidade de investigador ou carta.",
        "eventos_em_cadeia": ["recuperar_vida_sanidade"],
    },
    "ficar_atrasado": {
        "id": "ficar_atrasado",
        "categoria": "investigador",
        "descricao": "Aplica estado Atrasado a um investigador.",
        "eventos_em_cadeia": ["ficar_atrasado"],
    },
    "remover_atraso": {
        "id": "remover_atraso",
        "categoria": "investigador",
        "descricao": "Remove estado Atrasado de um investigador.",
        "eventos_em_cadeia": [],
    },
    "acao_extra": {
        "id": "acao_extra",
        "categoria": "investigador",
        "descricao": "Concede ação(ões) adicional(is) ou repetição de ação.",
        "eventos_em_cadeia": [],
    },
    "trocar_recursos": {
        "id": "trocar_recursos",
        "categoria": "investigador",
        "descricao": "Troca recursos, cartas, vida ou sanidade entre investigadores/cartas.",
        "eventos_em_cadeia": ["trocar"],
    },
    "devorar_investigador": {
        "id": "devorar_investigador",
        "categoria": "investigador",
        "descricao": "Devora/elimina um investigador (efeito de pacto/cenário).",
        "eventos_em_cadeia": [],
    },
    # Tabuleiro, Perdição, Marcadores, Mito & Vitrine (15)
    "colocar_perdicao": {
        "id": "colocar_perdicao",
        "categoria": "tabuleiro",
        "descricao": "Coloca ficha(s) de perdição em espaço, vizinhança ou ficha do cenário.",
        "eventos_em_cadeia": ["colocar_perdicao"],
    },
    "remover_perdicao": {
        "id": "remover_perdicao",
        "categoria": "tabuleiro",
        "descricao": "Remove ficha(s) de perdição de espaço, vizinhança ou ficha do cenário.",
        "eventos_em_cadeia": ["remover_perdicao"],
    },
    "mover_perdicao": {
        "id": "mover_perdicao",
        "categoria": "tabuleiro",
        "descricao": "Move perdição entre espaços ou para a ficha do cenário.",
        "eventos_em_cadeia": ["colocar_perdicao", "remover_perdicao"],
    },
    "fazer_aparecer_pista": {
        "id": "fazer_aparecer_pista",
        "categoria": "tabuleiro",
        "descricao": "Gera uma nova pista no tabuleiro conforme o baralho de eventos.",
        "eventos_em_cadeia": [],
    },
    "colocar_marcador": {
        "id": "colocar_marcador",
        "categoria": "tabuleiro",
        "descricao": "Coloca marcador(es) colorido(s)/oculto(s)/cicatriz/espectador no tabuleiro ou ficha.",
        "eventos_em_cadeia": [],
    },
    "remover_marcador": {
        "id": "remover_marcador",
        "categoria": "tabuleiro",
        "descricao": "Remove/descarta marcador(es) do tabuleiro ou ficha.",
        "eventos_em_cadeia": [],
    },
    "virar_marcador": {
        "id": "virar_marcador",
        "categoria": "tabuleiro",
        "descricao": "Revela/vira marcador ou move marcador entre tabuleiro e ficha.",
        "eventos_em_cadeia": ["alterar_codice"],
    },
    "alterar_mito": {
        "id": "alterar_mito",
        "categoria": "tabuleiro",
        "descricao": "Adiciona, devolve ou substitui fichas no repositório do mito.",
        "eventos_em_cadeia": ["alterar_repositorio_mito"],
    },
    "comprar_ficha_mito": {
        "id": "comprar_ficha_mito",
        "categoria": "tabuleiro",
        "descricao": "Compra e resolve ficha(s) do repositório do mito.",
        "eventos_em_cadeia": ["comprar_mito"],
    },
    "aplicar_anomalia": {
        "id": "aplicar_anomalia",
        "categoria": "tabuleiro",
        "descricao": "Coloca ou remove anomalia em uma vizinhança.",
        "eventos_em_cadeia": [],
    },
    "espalhar_terror": {
        "id": "espalhar_terror",
        "categoria": "tabuleiro",
        "descricao": "Espalha ficha e carta de terror em uma vizinhança.",
        "eventos_em_cadeia": [],
    },
    "explosao_portais": {
        "id": "explosao_portais",
        "categoria": "tabuleiro",
        "descricao": "Executa uma explosão de portais no baralho de eventos.",
        "eventos_em_cadeia": ["colocar_perdicao"],
    },
    "modificar_mapa": {
        "id": "modificar_mapa",
        "categoria": "tabuleiro",
        "descricao": "Adiciona peças, remove rotas ou altera conexões do mapa do cenário.",
        "eventos_em_cadeia": [],
    },
    "modificar_baralho_eventos": {
        "id": "modificar_baralho_eventos",
        "categoria": "tabuleiro",
        "descricao": "Mescla, separa, cria ou descarta cartas nos baralhos de eventos/encontros/investigações.",
        "eventos_em_cadeia": [],
    },
    "alterar_vitrine": {
        "id": "alterar_vitrine",
        "categoria": "tabuleiro",
        "descricao": "Renova, descarta itens ou altera capacidade/preço da vitrine.",
        "eventos_em_cadeia": [],
    },
    # Testes, Dados & Fluxo (9)
    "executar_teste": {
        "id": "executar_teste",
        "categoria": "testes",
        "descricao": "Solicita e avalia um teste de proficiência com ramos de sucesso/falha ou faixas.",
        "eventos_em_cadeia": ["antes_teste"],
    },
    "rolar_dado": {
        "id": "rolar_dado",
        "categoria": "testes",
        "descricao": "Rola dado(s) fora de teste (ex.: Pacto Obscuro, Manchetes).",
        "eventos_em_cadeia": [],
    },
    "modificar_teste": {
        "id": "modificar_teste",
        "categoria": "testes",
        "descricao": "Modifica dados, proficiência, modificador de monstro ou sucessos do teste atual.",
        "eventos_em_cadeia": [],
    },
    "rerrolar_dado": {
        "id": "rerrolar_dado",
        "categoria": "testes",
        "descricao": "Rerrola dado(s) no teste atual.",
        "eventos_em_cadeia": ["rerrolar_dado"],
    },
    "alterar_dado": {
        "id": "alterar_dado",
        "categoria": "testes",
        "descricao": "Altera diretamente o resultado/face de um dado.",
        "eventos_em_cadeia": [],
    },
    "escolha_jogador": {
        "id": "escolha_jogador",
        "categoria": "fluxo",
        "descricao": "Abre decisão interativa (múltipla escolha, custo opcional ou alvo).",
        "eventos_em_cadeia": [],
    },
    "resolver_encontro": {
        "id": "resolver_encontro",
        "categoria": "fluxo",
        "descricao": "Controla abertura, interrupção, olhada ou resolução de encontro.",
        "eventos_em_cadeia": ["fase_encontros"],
    },
    "encerrar_partida": {
        "id": "encerrar_partida",
        "categoria": "fluxo",
        "descricao": "Encerra a partida com desfecho de vitória ou derrota.",
        "eventos_em_cadeia": [],
    },
    "registrar_efeito_passivo": {
        "id": "registrar_efeito_passivo",
        "categoria": "fluxo",
        "descricao": "Registra regra ou modificador contínuo ativo na mesa/investigador.",
        "eventos_em_cadeia": [],
    },
}

# ==================== 2. BARRAMENTO DE EVENTOS (64/64 JANELAS) ====================

EVENTOS_CANONICOS = {
    "inicio_primeira_fase_acao": ["inicio_primeira_fase_acao"],
    "inicio_turno": ["inicio_turno"],
    "durante_turno": ["durante_turno"],
    "fim_turno": ["fim_turno"],
    "fim_fase_monstros": ["fim_fase_monstros"],
    "fase_encontros": ["fase_encontros"],
    "apos_encontro": ["apos_encontro"],
    "acerto_de_contas": ["acerto_de_contas"],
    "acao": ["acao"],
    "apos_acao": ["apos_acao"],
    "ao_mover": ["ao_mover"],
    "mover": ["apos_mover"],
    "coletar_recursos": ["apos_coletar_recursos"],
    "concentrar": ["apos_concentrar"],
    "gastar_concentracao": ["ao_gastar_concentracao"],
    "ao_defender": ["ao_defender"],
    "apos_defender": ["apos_defender"],
    "ao_analisar": ["ao_analisar"],
    "apos_analisar": ["apos_analisar"],
    "trocar": ["ao_trocar"],
    "ao_lancar_feitico": ["ao_lancar_feitico"],
    "apos_lancar_feitico": ["apos_lancar_feitico"],
    "antes_atacar": ["antes_atacar"],
    "ao_atacar": ["ao_atacar"],
    "ao_evadir": ["ao_evadir"],
    "apos_evadir": ["apos_evadir"],
    "engajar_monstro": ["ao_engajar_monstro", "apos_engajar_monstro"],
    "desengajar": ["ao_desengajar"],
    "surgir_monstro": ["ao_surgir_monstro"],
    "ativar_monstro": ["ao_ativar_monstro"],
    "antes_ataque_monstro": ["antes_ataque_monstro"],
    "causar_dano_monstro": ["apos_causar_dano_monstro"],
    "derrotar_monstro": ["apos_derrotar_monstro"],
    "antes_teste": ["antes_teste"],
    "apos_rolar_dados": ["apos_rolar_dados"],
    "rerrolar_dado": ["ao_rerrolar_dado"],
    "apos_rerrolar_dado": ["apos_rerrolar_dado"],
    "ao_falhar_teste": ["ao_falhar_teste"],
    "apos_falhar_teste": ["apos_falhar_teste"],
    "falhar_teste": ["ao_falhar_teste", "apos_falhar_teste"],
    "passar_teste": ["apos_passar_teste"],
    "apos_teste": ["apos_teste"],
    "apos_teste_com_um": ["apos_teste_com_um"],
    "sofrer_dano": ["ao_sofrer_dano", "apos_sofrer_dano"],
    "sofrer_horror": ["ao_sofrer_horror", "apos_sofrer_horror"],
    "recuperar_vida_sanidade": ["apos_recuperar_vida_sanidade"],
    "ficar_atrasado": ["apos_ficar_atrasado"],
    "receber_pista": ["apos_receber_pista"],
    "ganhar_espolio": ["ao_ganhar_espolio", "apos_ganhar_espolio"],
    "gastar_espolio": ["apos_gastar_espolio"],
    "antes_adquirir_item": ["antes_adquirir_item"],
    "adquirir_item": ["ao_adquirir_item"],
    "receber_carta": ["ao_receber_carta"],
    "descartar_carta": ["ao_descartar_carta"],
    "receber_condicao": ["ao_receber_condicao"],
    "colocar_perdicao": ["ao_colocar_perdicao"],
    "remover_perdicao": ["apos_remover_perdicao"],
    "comprar_mito": ["ao_comprar_mito"],
    "alterar_repositorio_mito": ["ao_alterar_repositorio_mito"],
    "alterar_codice": ["ao_alterar_codice"],
    "passivo": ["passivo"],
}

ALIASES_EVENTO = {
    "ao_engajar": "engajar_monstro",
    "apos_engajar": "engajar_monstro",
    "ao_derrotar_monstro": "derrotar_monstro",
    "apos_derrotar": "derrotar_monstro",
    "ao_virar_codice": "alterar_codice",
    "ao_colocar_codice": "alterar_codice",
    "ao_arquivar_codice": "alterar_codice",
    "apos_mover": "mover",
    "apos_coletar_recursos": "coletar_recursos",
    "apos_concentrar": "concentrar",
    "ao_gastar_concentracao": "gastar_concentracao",
    "ao_trocar": "trocar",
    "ao_desengajar": "desengajar",
    "ao_surgir_monstro": "surgir_monstro",
    "ao_ativar_monstro": "ativar_monstro",
    "apos_causar_dano_monstro": "causar_dano_monstro",
    "apos_derrotar_monstro": "derrotar_monstro",
    "ao_rerrolar_dado": "rerrolar_dado",
    "apos_passar_teste": "passar_teste",
    "ao_sofrer_dano": "sofrer_dano",
    "apos_sofrer_dano": "sofrer_dano",
    "ao_sofrer_horror": "sofrer_horror",
    "apos_sofrer_horror": "sofrer_horror",
    "apos_recuperar_vida_sanidade": "recuperar_vida_sanidade",
    "apos_ficar_atrasado": "ficar_atrasado",
    "apos_receber_pista": "receber_pista",
    "ao_ganhar_espolio": "ganhar_espolio",
    "apos_ganhar_espolio": "ganhar_espolio",
    "apos_gastar_espolio": "gastar_espolio",
    "ao_adquirir_item": "adquirir_item",
    "ao_receber_carta": "receber_carta",
    "ao_descartar_carta": "descartar_carta",
    "ao_receber_condicao": "receber_condicao",
    "ao_colocar_perdicao": "colocar_perdicao",
    "apos_remover_perdicao": "remover_perdicao",
    "ao_comprar_mito": "comprar_mito",
    "ao_alterar_repositorio_mito": "alterar_repositorio_mito",
    "ao_alterar_codice": "alterar_codice",
    "acerto": "acerto_de_contas",
    "apos_dano_monstro": "causar_dano_monstro",
    "ao_exaurir": "ativar_monstro",
    "apos_ataque_monstro": "antes_ataque_monstro",
}

# ==================== 3. POOL DE CONDIÇÕES (CARD_TTS RESOLVIDOS) ====================

POOL_CONDICOES_TTS = {
    "Maculado": {"card_tts_pool": [62100, 62101, 62102, 62103, 62104, 62105], "lado_inicial": "Back", "oculta": True},
    "Procurado": {"card_tts_pool": [27500, 27600, 27700, 27800, 27900, 28000], "lado_inicial": "Back", "oculta": True},
    "Pacto Obscuro": {"card_tts_pool": [589801, 589802, 589803, 589804, 589805, 589806, 51800, 51900], "lado_inicial": "Back", "oculta": True},
    "Pacto Obscuro Base": {"card_tts_pool": [589801, 589802, 589803, 589804, 589805, 589806], "lado_inicial": "Back", "oculta": True},
    "Pacto Obscuro SOT": {"card_tts_pool": [51800, 51900], "lado_inicial": "Back", "oculta": True},
    "Abençoado": {"card_tts_pool": [589700], "lado_inicial": "Back", "oculta": False},
    "Amaldiçoado": {"card_tts_pool": [589700], "lado_inicial": "Face", "oculta": False},
    "Motivado": {"card_tts_pool": [103200], "lado_inicial": "Face", "oculta": False},
    "Fatigado": {"card_tts_pool": [103200], "lado_inicial": "Back", "oculta": False},
    "aleatoria": {
        "card_tts_pool": [
            27500, 27600, 27700, 27800, 27900, 28000,
            51800, 51900,
            62100, 62101, 62102, 62103, 62104, 62105,
            103200, 589700,
            589801, 589802, 589803, 589804, 589805, 589806,
        ],
        "lado_inicial": "Back",
        "oculta": True,
    },
}

# ==================== 4. MAPAS FECHADOS (100% COBERTURA) ====================

MAPA_PASSOS_CODICE_LUA = {
    "acrescentar": "colocar_carta_codice",
    "acrescentar_aleatoria": "colocar_carta_codice",
    "acrescentar_restante": "colocar_carta_codice",
    "adesao_individual": "escolha_jogador",
    "adicionar_pecas": "modificar_mapa",
    "aparecer_cultista_fundo": "spawn_monstro",
    "aparecer_epico": "spawn_epico",
    "aparecer_loja_reservados": "spawn_monstro",
    "aparecer_monstro": "spawn_monstro",
    "aparecer_reservado": "spawn_monstro",
    "arquivar": "arquivar_carta_codice",
    "arquivar_intervalo": "arquivar_carta_codice",
    "arquivar_outras_nao_rumor": "arquivar_carta_codice",
    "arquivar_se_ativas": "arquivar_carta_codice",
    "causar_dano_epico": "causar_dano_monstro",
    "colocar_cartas_vizinhancas": "anexar_carta_codice",
    "colocar_cicatriz": "colocar_marcador",
    "colocar_espectador": "colocar_marcador",
    "colocar_marcador_branco": "colocar_marcador",
    "colocar_marcadores": "colocar_marcador",
    "colocar_marcadores_centros": "colocar_marcador",
    "colocar_monstro_loja_fundo": "spawn_monstro",
    "colocar_pista_carta": "alterar_pista",
    "criar_baralho_investigacoes": "modificar_baralho_eventos",
    "dano_engajados_e_descartar": "sofrer_dano_horror",
    "dano_horror": "sofrer_dano_horror",
    "dano_horror_proximo": "sofrer_dano_horror",
    "dano_horror_todos_e_aliados": "sofrer_dano_horror",
    "dano_horror_todos_salvo_pista_coletiva": "sofrer_dano_horror",
    "dano_ou_horror_cada": "sofrer_dano_horror",
    "decisao_do_grupo": "escolha_jogador",
    "derrota": "encerrar_partida",
    "derrotar_nao_epicos": "derrotar_monstro",
    "descartar_brancos_ficha": "remover_marcador",
    "descartar_marcadores_e_pistas": "remover_marcador",
    "descartar_marcadores_restantes": "remover_marcador",
    "descartar_marcadores_subterraneo": "remover_marcador",
    "descartar_nao_revelados": "remover_marcador",
    "descartar_pistas_carta": "alterar_pista",
    "descartar_pistas_da_ficha": "alterar_pista",
    "descartar_pistas_ficha": "alterar_pista",
    "descartar_proximo_opcao": "descartar_carta",
    "descartar_rotas": "modificar_mapa",
    "devolver_marcadores_brancos": "remover_marcador",
    "devolver_monstros_loja_caixa": "remover_monstro_baralho",
    "devorar_no_espaco": "devorar_investigador",
    "distribuir_marcadores": "colocar_marcador",
    "embaralhar_loja_reservados": "embaralhar_carta_baralho",
    "embaralhar_loja_restantes": "embaralhar_carta_baralho",
    "embaralhar_no_topo": "embaralhar_carta_baralho",
    "engajar": "engajar_monstro",
    "escolher_vizinhancas_distintas": "escolha_jogador",
    "espalhar_perdicao": "colocar_perdicao",
    "espalhar_terror": "espalhar_terror",
    "explosao_portais": "explosao_portais",
    "horror": "sofrer_dano_horror",
    "inserir_encontro_subterraneo": "modificar_baralho_eventos",
    "interromper_encontro": "resolver_encontro",
    "ler_verso": "ler_verso_codice",
    "manter_apenas_vermelho": "remover_marcador",
    "marcador_oculto_por_vizinhanca": "colocar_marcador",
    "mesclar_eventos_reservados": "modificar_baralho_eventos",
    "mesclar_eventos_subterraneo": "modificar_baralho_eventos",
    "mito": "comprar_ficha_mito",
    "mito_acrescentar": "alterar_mito",
    "mito_substituir": "alterar_mito",
    "mover_desgarrado_instavel": "mover_monstro",
    "mover_epico": "mover_monstro",
    "mover_epico_para_portador": "mover_monstro",
    "mover_marcador_para_ficha": "virar_marcador",
    "mover_outros_para_ficha": "virar_marcador",
    "ocultar_sob_carta": "associar_carta",
    "perdicao": "colocar_perdicao",
    "perdicao_cenario": "colocar_perdicao",
    "perdicao_desgarrado": "colocar_perdicao",
    "perdicao_instavel": "colocar_perdicao",
    "perdicao_outros_espacos_vizinhanca": "colocar_perdicao",
    "perdicao_todos_espacos_subterraneo": "colocar_perdicao",
    "pistas_cenario": "alterar_pista",
    "prender_ficha_sob_160": "associar_carta",
    "receber": "entregar_carta",
    "receber_feiticos": "comprar_carta",
    "remover_dano_cenario": "curar_monstro",
    "remover_dano_horror_cenario": "curar_vida_sanidade",
    "remover_eventos_topo": "modificar_baralho_eventos",
    "remover_horror_cenario": "curar_vida_sanidade",
    "remover_marcadores_restantes": "remover_marcador",
    "remover_perdicao": "remover_perdicao",
    "remover_perdicao_cenario": "remover_perdicao",
    "remover_perdicao_espaco": "remover_perdicao",
    "separar": "modificar_baralho_eventos",
    "sortear_duas_e_arquivar_uma": "arquivar_carta_codice",
    "teste_opcional": "executar_teste",
    "virar": "virar_carta_codice",
    "vitoria": "encerrar_partida",
}

MAPA_EFEITOS_HABILIDADE = {
    "acao_extra": "acao_extra",
    "adicionar_sucessos": "modificar_teste",
    "adquirir_item": "comprar_carta",
    "alocar_dano_carta": "sofrer_dano_horror",
    "alocar_horror_carta": "sofrer_dano_horror",
    "analisar_pista": "analisar_pista",
    "associar_carta": "associar_carta",
    "aumentar_vitrine": "alterar_vitrine",
    "bloquear_ativacao_monstro": "bloquear_ativacao_monstro",
    "bonus_proficiencia": "modificar_teste",
    "causar_dano": "causar_dano_monstro",
    "colocar_perdicao": "colocar_perdicao",
    "compartilhar_item": "trocar_recursos",
    "comprar_fichas_mito": "comprar_ficha_mito",
    "concentracao_dupla": "concentrar",
    "concentrar": "concentrar",
    "copiar_acao_outro": "escolha_jogador",
    "curar_carta": "curar_vida_sanidade",
    "curar_sanidade": "curar_vida_sanidade",
    "curar_vida": "curar_vida_sanidade",
    "derrotar_monstro": "derrotar_monstro",
    "descartar_carta": "descartar_carta",
    "descartar_condicao": "descartar_condicao",
    "descartar_topo_encontros": "resolver_encontro",
    "desconto_item": "alterar_vitrine",
    "desengajar": "desengajar_monstro",
    "dinheiro_na_carta": "alterar_dinheiro",
    "dobrar_valor_concentracao": "registrar_efeito_passivo",
    "entregar_concentracao": "trocar_recursos",
    "escolher_presa": "mover_monstro",
    "evitar_dano": "sofrer_dano_horror",
    "evitar_horror": "sofrer_dano_horror",
    "exaurir_monstro": "exaurir_monstro",
    "fazer_aparecer_pista": "fazer_aparecer_pista",
    "ganhar_dinheiro": "alterar_dinheiro",
    "ganhar_espolio": "alterar_espolio",
    "ganhar_pista": "alterar_pista",
    "guardar_concentracao": "associar_carta",
    "ignorar_engajamento": "registrar_efeito_passivo",
    "ignorar_ficha_mito": "comprar_ficha_mito",
    "impedir_acerto_contas": "registrar_efeito_passivo",
    "imune_condicao": "registrar_efeito_passivo",
    "intervir_engajamento": "engajar_monstro",
    "limite_concentracao": "registrar_efeito_passivo",
    "mao_extra": "registrar_efeito_passivo",
    "modificar_proficiencia_base": "registrar_efeito_passivo",
    "mover": "mover_investigador",
    "mover_com_aliados": "mover_investigador",
    "mover_monstro": "mover_monstro",
    "mover_perdicao": "mover_perdicao",
    "mudar_dado": "alterar_dado",
    "olhar_baralho_encontros": "resolver_encontro",
    "receber_carta": "entregar_carta",
    "receber_condicao": "receber_condicao",
    "regra_sucesso_especial": "registrar_efeito_passivo",
    "regras_troca": "trocar_recursos",
    "remover_atraso": "remover_atraso",
    "remover_monstro_baralho": "remover_monstro_baralho",
    "remover_perdicao": "remover_perdicao",
    "renovar_vitrine": "alterar_vitrine",
    "repetir_acao": "acao_extra",
    "rerrolar_dados": "rerrolar_dado",
    "resolver_encontro": "resolver_encontro",
    "restricao_carta": "registrar_efeito_passivo",
    "retornar_carta_associada": "retornar_carta_associada",
    "rolar_dados_extras": "modificar_teste",
    "seis_vale_dois_sucessos": "registrar_efeito_passivo",
    "somar_dado": "alterar_dado",
    "substituir_acervo_dados": "modificar_teste",
    "substituir_compra_mito": "comprar_ficha_mito",
    "substituir_proficiencia": "modificar_teste",
    "tabela_luvas_boxe": "modificar_teste",
    "testar_e_resolver": "executar_teste",
    "tratar_modificador_monstro": "modificar_teste",
    "trocar_dano_por_horror": "sofrer_dano_horror",
    "trocar_vida_sanidade": "trocar_recursos",
    "virar_carta": "virar_carta",
}

MAPA_CUSTOS_HABILIDADE = {
    "acao": "acao_extra",
    "acao_substituicao": "acao_extra",
    "associar_esta": "associar_carta",
    "colocar_perdicao_espaco": "colocar_perdicao",
    "concentracao": "descartar_concentracao",
    "custo_horror_feitico": "sofrer_dano_horror",
    "dano": "sofrer_dano_horror",
    "dano_carta": "sofrer_dano_horror",
    "dano_direto": "sofrer_dano_horror",
    "descartar_esta": "descartar_carta",
    "descartar_item": "descartar_carta",
    "descartar_item_ou_feitico": "descartar_carta",
    "descartar_tomo": "descartar_carta",
    "descartar_vitrine": "alterar_vitrine",
    "dinheiro": "alterar_dinheiro",
    "espolio": "alterar_espolio",
    "ficar_atrasado": "ficar_atrasado",
    "horror": "sofrer_dano_horror",
    "horror_carta": "sofrer_dano_horror",
    "horror_direto": "sofrer_dano_horror",
    "maos": "registrar_efeito_passivo",
    "pista": "alterar_pista",
    "receber_condicao": "receber_condicao",
    "remover_dado": "modificar_teste",
    "rerrolar_sucesso": "rerrolar_dado",
}

MAPA_PASSOS_CONDICAO = {
    "acao_extra": "acao_extra",
    "aparecer_monstro_cada_espaco_vizinhanca": "spawn_monstro",
    "aparecer_monstro_espaco": "spawn_monstro",
    "colocar_perdicao": "colocar_perdicao",
    "comprar_fichas_mito": "comprar_ficha_mito",
    "condicao": "registrar_efeito_passivo",
    "curar_todos_monstros": "curar_monstro",
    "custo_extra_remover_dado": "registrar_efeito_passivo",
    "dano_horror_outro": "sofrer_dano_horror",
    "descartar_arma_nao_curiosidade": "descartar_carta",
    "descartar_carta": "descartar_carta",
    "descartar_condicao": "descartar_condicao",
    "descartar_exceto_fase_virada": "descartar_condicao",
    "descartar_pistas_coletivas": "alterar_pista",
    "descartar_se_nao_engajado": "descartar_condicao",
    "descartar_talento_ou_todas_concentracoes": "escolha_jogador",
    "descartar_talentos_reputacao": "descartar_carta",
    "descartar_todas_concentracoes": "descartar_concentracao",
    "descartar_todo_dinheiro": "alterar_dinheiro",
    "devorar": "devorar_investigador",
    "divida": "escolha_jogador",
    "engajar_no_dono": "engajar_monstro",
    "escolher_proficiencia_penalizada": "escolha_jogador",
    "exclusivo_dono": "registrar_efeito_passivo",
    "ficar_atrasado": "ficar_atrasado",
    "imediato": "escolha_jogador",
    "impedir_condicao": "registrar_efeito_passivo",
    "impedir_evadir_desengajar": "registrar_efeito_passivo",
    "impedir_receber_reputacao": "registrar_efeito_passivo",
    "limite_concentracao": "registrar_efeito_passivo",
    "monstro_condicao": "spawn_monstro",
    "monstros_engajados_atacam": "sofrer_dano_horror",
    "penalidade_proficiencia_escolhida": "registrar_efeito_passivo",
    "persistente": "registrar_efeito_passivo",
    "receber_condicao": "receber_condicao",
    "regra_sucesso_especial": "registrar_efeito_passivo",
    "rolar_dado": "rolar_dado",
    "sofrer_dano": "sofrer_dano_horror",
    "sofrer_dano_horror": "sofrer_dano_horror",
    "sofrer_dano_horror_direto": "sofrer_dano_horror",
    "teste_faixas": "executar_teste",
    "virar_carta": "virar_carta",
}

MAPA_PASSOS_MANCHETE = {
    "acrescimo_preco_vitrine": "alterar_vitrine",
    "adicionar_ao_codice": "colocar_carta_codice",
    "aparecer_monstro": "spawn_monstro",
    "colocar_perdicao": "colocar_perdicao",
    "comprar_fichas_mito": "comprar_ficha_mito",
    "concentrar": "concentrar",
    "dano": "sofrer_dano_horror",
    "dano_descartar_rumor": "escolha_jogador",
    "dano_e_horror": "sofrer_dano_horror",
    "descartar_concentracao": "descartar_concentracao",
    "descartar_feitico": "descartar_carta",
    "descartar_item": "descartar_carta",
    "descartar_item_vitrine": "alterar_vitrine",
    "descartar_rumor": "descartar_carta",
    "desengajar_todos": "desengajar_monstro",
    "escolher_monstro_nao_epico_sofrer_vida_e_derrotar": "derrotar_monstro",
    "explosao_de_portais": "explosao_portais",
    "fazer_aparecer_pista": "fazer_aparecer_pista",
    "ficar_atrasado": "ficar_atrasado",
    "ganhar_dinheiro": "alterar_dinheiro",
    "ganhar_espolio": "alterar_espolio",
    "monstro_ou_cancelar": "escolha_jogador",
    "mover": "mover_investigador",
    "pista": "alterar_pista",
    "pista_ou_perdicao_explosao": "escolha_jogador",
    "por_cada_carta": "escolha_jogador",
    "por_contagem": "escolha_jogador",
    "receber_carta": "entregar_carta",
    "receber_condicao": "receber_condicao",
    "reduzir_vida_maxima_todos": "registrar_efeito_passivo",
    "reduzir_vitrine": "alterar_vitrine",
    "rolar_dado_dividir_dano_horror": "rolar_dado",
    "se_monstros_vizinhanca": "escolha_jogador",
    "se_possui_pista": "escolha_jogador",
    "se_sem_perdicao_espaco": "escolha_jogador",
    "se_vizinhanca_pistas": "escolha_jogador",
    "sofrer_dano": "sofrer_dano_horror",
    "sofrer_dano_horror": "sofrer_dano_horror",
    "sofrer_horror": "sofrer_dano_horror",
    "todos_testam_depois_pista": "executar_teste",
}

MAPA_PASSOS_ENCONTRO = {
    "alternativa_teste_ou_custo": "escolha_jogador",
    "anomalia": "aplicar_anomalia",
    "aposentar": "escolha_jogador",
    "apostar": "escolha_jogador",
    "atrasado": "ficar_atrasado",
    "carta": "entregar_carta",
    "comprar_fichas_mito": "comprar_ficha_mito",
    "concentrar": "concentrar",
    "condicao": "receber_condicao",
    "custo_opcional": "escolha_jogador",
    "dano": "sofrer_dano_horror",
    "descartar_pista": "alterar_pista",
    "dinheiro": "alterar_dinheiro",
    "encontro": "resolver_encontro",
    "escolha_interna": "escolha_jogador",
    "escolha_opcoes": "escolha_jogador",
    "espolio": "alterar_espolio",
    "evento": "resolver_encontro",
    "fazer_aparecer_pista": "fazer_aparecer_pista",
    "horror": "sofrer_dano_horror",
    "monstro": "spawn_monstro",
    "mover": "mover_investigador",
    "nenhuma": "resolver_encontro",
    "perdicao": "colocar_perdicao",
    "receber_pista": "alterar_pista",
    "recuperar": "curar_vida_sanidade",
    "terror": "espalhar_terror",
    "teste": "executar_teste",
    "trocar": "trocar_recursos",
}

MAPA_ESPREITADOR_EFEITOS = {
    "cada_investigador_dano": "sofrer_dano_horror",
    "cada_investigador_descarta_concentracao": "descartar_concentracao",
    "cada_investigador_horror": "sofrer_dano_horror",
    "devolver_ficha_monstro_mito": "alterar_mito",
    "lider_compra_mito": "comprar_ficha_mito",
    "mais_proximo_atrasado": "ficar_atrasado",
    "mais_proximo_horror": "sofrer_dano_horror",
    "mover_perdicao_para_cenario": "mover_perdicao",
    "perdicao_adjacente": "colocar_perdicao",
    "perdicao_adjacente_mais_perdicao": "colocar_perdicao",
    "perdicao_espaco_fixo": "colocar_perdicao",
    "perdicao_espaco_instavel": "colocar_perdicao",
    "perdicao_este_espaco": "colocar_perdicao",
    "vizinhanca_dano": "sofrer_dano_horror",
}

MAPA_PASSOS_MONSTRO = {
    "alocar_dano_itens": "sofrer_dano_horror",
    "aparecer": "spawn_monstro",
    "arrastar_para_instavel": "mover_investigador",
    "arrastar_para_maior_perdicao": "mover_investigador",
    "atacar": "sofrer_dano_horror",
    "auto_dano": "causar_dano_monstro",
    "bonus_evasao_espolio": "alterar_espolio",
    "colocar_perdicao": "colocar_perdicao",
    "condicao_ou_dano": "escolha_jogador",
    "condicao_ou_perdicao": "escolha_jogador",
    "converter_em_aliado": "entregar_carta",
    "converter_em_condicao": "receber_condicao",
    "curar_monstro": "curar_monstro",
    "dano_ou_perdicao": "escolha_jogador",
    "definir_presa": "mover_monstro",
    "derrotar_monstro": "derrotar_monstro",
    "descartar_com_custo": "descartar_carta",
    "descartar_concentracao": "descartar_concentracao",
    "desengajar_e_mover": "desengajar_monstro",
    "desengajar_salvo_concentracao": "escolha_jogador",
    "engajar": "engajar_monstro",
    "expulsar_para_instavel": "mover_investigador",
    "ficar_atrasado": "ficar_atrasado",
    "maldicao_ou_espolio": "escolha_jogador",
    "mover_em_direcao": "mover_monstro",
    "mover_para_instavel": "mover_monstro",
    "mover_perdicao_para_cenario": "mover_perdicao",
    "pagar_concentracao_derrotar": "escolha_jogador",
    "pagar_perdicao_derrotar": "escolha_jogador",
    "penalidade_dados": "modificar_teste",
    "perdicao_ou_maldicao": "escolha_jogador",
    "preparar_monstro": "virar_carta",
    "receber_condicao": "receber_condicao",
    "recompensa_carta": "comprar_carta",
    "recompensa_movimento": "mover_investigador",
    "remover_perdicao": "remover_perdicao",
    "sofrer_dano": "sofrer_dano_horror",
    "sofrer_horror": "sofrer_dano_horror",
    "teste_derrota_mito": "executar_teste",
    "teste_engajar": "executar_teste",
    "teste_maldicao": "executar_teste",
}

# ==================== 5. PASSOS SIMBÓLICOS DAS 17 ESCOLHAS DO CÓDICE ====================

def _op_cod(op, numero, archive, cards_by_num, **extra):
    row = {"op": op, "numero": int(numero)}
    tts = archive.get(int(numero))
    if tts is not None:
        row["card_tts"] = int(tts)
    nm = cards_by_num.get(int(numero))
    if nm:
        row["nome"] = nm
    for k, v in extra.items():
        if v is not None:
            row[k] = v
    return row


def _compile_choice_token(tok, archive, cards_by_num):
    m_add = re.fullmatch(r"acrescentar_(\d+)(_verso)?", tok)
    if m_add:
        num = int(m_add.group(1))
        lado = "Back" if m_add.group(2) else "Face"
        return [_op_cod("colocar_carta_codice", num, archive, cards_by_num, lado=lado)]
    m_arq = re.fullmatch(r"arquivar_(\d+)", tok)
    if m_arq:
        return [_op_cod("arquivar_carta_codice", int(m_arq.group(1)), archive, cards_by_num)]
    m_vir = re.fullmatch(r"virar_(\d+)", tok)
    if m_vir:
        return [_op_cod("virar_carta_codice", int(m_vir.group(1)), archive, cards_by_num, para_lado="Back")]
    m_lv = re.fullmatch(r"ler_verso_(\d+)", tok)
    if m_lv:
        return [_op_cod("ler_verso_codice", int(m_lv.group(1)), archive, cards_by_num)]
    m_ap = re.fullmatch(r"aparecer_(\d+)", tok)
    if m_ap:
        return [_op_cod("spawn_epico", int(m_ap.group(1)), archive, cards_by_num)]

    specials = {
        "abencoado_ou_curar": [
            {"op": "escolha_jogador", "opcoes_simples": ["receber_abencoado", "curar_vida_sanidade"]},
        ],
        "acrescentar_44_45_obannion": [
            _op_cod("colocar_carta_codice", 44, archive, cards_by_num, lado="Back"),
            _op_cod("colocar_carta_codice", 45, archive, cards_by_num, lado="Back"),
        ],
        "acrescentar_44_45_sheldon": [
            _op_cod("colocar_carta_codice", 44, archive, cards_by_num, lado="Face"),
            _op_cod("colocar_carta_codice", 45, archive, cards_by_num, lado="Face"),
        ],
        "aleijador": [
            {"op": "entregar_carta", "alvo": "investigador", "card_tts": 44200, "nome": "O Aleijador"},
        ],
        "aparecer_rival": [
            {"op": "spawn_monstro", "origem": "gangue_rival", "quantidade": 1},
        ],
        "aposentar": [
            {"op": "descartar_carta", "alvo": "investigador_esta_carta"},
        ],
        "arquivar_42_43": [
            _op_cod("arquivar_carta_codice", 42, archive, cards_by_num),
            _op_cod("arquivar_carta_codice", 43, archive, cards_by_num),
        ],
        "curar_san_2": [{"op": "curar_vida_sanidade", "sanidade": 2}],
        "curar_vida_2": [{"op": "curar_vida_sanidade", "vida": 2}],
        "dano_4_horror_4": [{"op": "sofrer_dano_horror", "dano": 4, "horror": 4}],
        "dano_direto_1": [{"op": "sofrer_dano_horror", "dano": 1, "direto": True}],
        "derrota": [{"op": "encerrar_partida", "desfecho": "derrota"}],
        "descartar_itens_5": [{"op": "descartar_carta", "categoria": "item", "valor_min": 5}],
        "descartar_reliquia": [{"op": "descartar_carta", "categoria": "artefato", "nome": "Relíquia Abissal"}],
        "descartar_talento_ou_feiticos": [{"op": "escolha_jogador", "opcoes_simples": ["descartar_1_talento", "descartar_2_feiticos"]}],
        "deter_fim": [{"op": "executar_teste", "modo": "deter_fim"}],
        "embaralhar_1_obannion": [{"op": "embaralhar_carta_baralho", "familia": "obannion", "quantidade": 1, "baralho": "monstros"}],
        "embaralhar_1_sheldon": [{"op": "embaralhar_carta_baralho", "familia": "sheldon", "quantidade": 1, "baralho": "monstros"}],
        "embaralhar_loja": [{"op": "embaralhar_carta_baralho", "familia": "loja", "baralho": "monstros"}],
        "embaralhar_obannion": [{"op": "embaralhar_carta_baralho", "familia": "obannion", "baralho": "monstros"}],
        "embaralhar_sheldon": [{"op": "embaralhar_carta_baralho", "familia": "sheldon", "baralho": "monstros"}],
        "horror_direto_1": [{"op": "sofrer_dano_horror", "horror": 1, "direto": True}],
        "lider_compra_mito": [{"op": "comprar_ficha_mito", "alvo": "lider", "quantidade": 1}],
        "limpador": [
            {"op": "entregar_carta", "alvo": "investigador", "card_tts": 44300, "nome": "O Limpador"},
        ],
        "mito_monstro": [{"op": "alterar_mito", "acao": "acrescentar", "ficha": "monstro", "quantidade": 1}],
        "mito_monstro_explosao": [
            {"op": "alterar_mito", "acao": "acrescentar", "ficha": "monstro", "quantidade": 1},
            {"op": "alterar_mito", "acao": "acrescentar", "ficha": "explosao_portais", "quantidade": 1},
        ],
        "mito_perdicao": [{"op": "alterar_mito", "acao": "acrescentar", "ficha": "perdicao", "quantidade": 1}],
        "mover_azul": [{"op": "virar_marcador", "cor": "azul", "destino": "ficha"}],
        "mover_verde": [{"op": "virar_marcador", "cor": "verde", "destino": "ficha"}],
        "mover_vermelho": [{"op": "virar_marcador", "cor": "vermelho", "destino": "ficha"}],
        "perdicao_local": [{"op": "colocar_perdicao", "alvo": "este_espaco", "quantidade": 1}],
        "receber_pacto": [
            {
                "op": "receber_condicao",
                "condicao": "Pacto Obscuro",
                "card_tts_pool": list(POOL_CONDICOES_TTS["Pacto Obscuro Base"]["card_tts_pool"]),
                "lado_inicial": "Back",
            }
        ],
    }
    if tok in specials:
        return [dict(x) for x in specials[tok]]
    raise ValueError(f"Token simbólico de escolha do códice sem mapeamento: {tok!r}")


# ==================== 6. COMPILAÇÃO DE `codice_por_tts` (165 CARTAS × 2 LADOS) ====================

def _parse_condicao_eval(gatilho):
    g = (gatilho or "").strip()
    m = re.fullmatch(r"([a-z_]+)\s*(>=|<=|==|>|<)\s*(\d+)", g)
    if m:
        return {"tipo": "comparacao", "campo": m.group(1), "operador": m.group(2), "valor": int(m.group(3))}
    if g in ("ao_virar", "entrada", "ao_resolver"):
        return {"tipo": "imediato", "gatilho": g}
    return {"tipo": "evento", "gatilho": g}


def _compile_transition_op(t, archive, cards_by_num):
    ttype = t.get("tipo")
    alvo = int(t.get("alvo") or 0)
    cond = t.get("condicao") or ""
    if ttype == "acrescentar":
        lado_dest = "Back" if "verso" in cond.lower() else "Face"
        return _op_cod("colocar_carta_codice", alvo, archive, cards_by_num, lado=lado_dest, detalhe=cond)
    if ttype == "virar":
        return _op_cod("virar_carta_codice", alvo, archive, cards_by_num, detalhe=cond)
    if ttype == "arquivar":
        return _op_cod("arquivar_carta_codice", alvo, archive, cards_by_num, detalhe=cond)
    if ttype == "aparecer_epico":
        return _op_cod("spawn_epico", alvo, archive, cards_by_num, detalhe=cond)
    if ttype == "embaralhar_no_topo":
        return _op_cod("embaralhar_carta_baralho", alvo, archive, cards_by_num, posicao="topo", detalhe=cond)
    if ttype == "separar":
        return _op_cod("modificar_baralho_eventos", alvo, archive, cards_by_num, acao="separar", detalhe=cond)
    if ttype == "ler_verso":
        return _op_cod("ler_verso_codice", alvo, archive, cards_by_num, detalhe=cond)
    if ttype == "anexar":
        return _op_cod("anexar_carta_codice", alvo, archive, cards_by_num, detalhe=cond)
    if ttype == "comparar_perdicao":
        return _op_cod("executar_teste", alvo, archive, cards_by_num, modo="comparar_perdicao", detalhe=cond)
    if ttype == "mover_pista":
        return _op_cod("alterar_pista", alvo, archive, cards_by_num, acao="mover_para_codice", detalhe=cond)
    raise ValueError(f"Tipo de transição de códice desconhecido: {ttype!r}")


def _compile_external_op(ex, archive):
    cat = ex.get("categoria") or ""
    acao = ex.get("acao") or ""
    alvo = ex.get("alvo") or ""
    det = ex.get("detalhe") or ""
    cids = [int(x) for x in (ex.get("card_ids") or [])]

    op_name = "registrar_efeito_passivo"
    if cat == "monstro":
        if acao == "derrotar_todos":
            op_name = "derrotar_monstro"
        elif acao in ("embaralhar_reservados",):
            op_name = "embaralhar_carta_baralho"
        elif acao in ("remover_e_acerto", "devolver"):
            op_name = "remover_monstro_baralho"
        else:
            op_name = "spawn_monstro"
    elif cat == "epico":
        if acao in ("aparecer", "escolher_invocacao"):
            op_name = "spawn_epico"
        elif acao == "dano_substituto":
            op_name = "causar_dano_monstro"
        else:
            op_name = "registrar_efeito_passivo"
    elif cat == "especial":
        op_name = "entregar_carta"
    elif cat == "condicao":
        op_name = "receber_condicao"
    elif cat == "mito":
        op_name = "alterar_mito"
    elif cat == "ficha":
        op_name = "mover_perdicao" if acao == "redistribuir" else "colocar_perdicao"
    elif cat == "acerto":
        op_name = "colocar_perdicao" if acao == "perdicao" else "registrar_efeito_passivo"
    elif cat == "marcador":
        op_name = "colocar_marcador"
    elif cat == "mapa":
        op_name = "modificar_mapa"
    elif cat == "baralho":
        if acao == "ativar":
            op_name = "aplicar_anomalia"
        elif acao == "espalhar":
            op_name = "espalhar_terror"
        else:
            op_name = "modificar_baralho_eventos"
    elif cat == "desfecho":
        op_name = "encerrar_partida"
    elif cat == "investigador":
        op_name = "trocar_recursos"
    elif cat == "encontro":
        op_name = "resolver_encontro"
    elif cat == "artefato":
        op_name = "entregar_carta"
    elif cat == "carta_oculta":
        op_name = "associar_carta"

    row = {"op": op_name, "categoria": cat, "acao": acao, "alvo": alvo, "detalhe": det}
    if cids:
        row["card_ids"] = cids
    if ex.get("espaco_spawn"):
        row["espaco_spawn"] = ex["espaco_spawn"]
    if ex.get("engajado_investigador"):
        row["engajado_investigador"] = True
    if ex.get("entregar_lider"):
        row["entregar_lider"] = True
    if cat == "desfecho":
        if "vitoria" in acao:
            row["desfecho"] = "vitoria"
        elif "derrota" in acao:
            row["desfecho"] = "derrota"
        else:
            row["desfecho"] = "condicional"
    return row


def _infer_side_from_text(text_blob, face_txt, back_txt, transitions):
    b_low = (text_blob or "").lower()
    f_low = (face_txt or "").lower()
    bk_low = (back_txt or "").lower()
    if "(face)" in b_low:
        return "Face"
    if "(back)" in b_low or "(verso)" in b_low:
        return "Back"
    if "ao virar" in b_low or "verso de #" in b_low:
        return "Back"
    tokens = [w for w in re.findall(r"[a-zà-ú0-9#]{4,}", b_low) if w not in ("para", "com", "sem", "uma", "por", "cada", "mais", "como", "sobre", "ficha", "carta")]
    if tokens:
        f_score = sum(1 for w in tokens if w in f_low)
        b_score = sum(1 for w in tokens if w in bk_low)
        if b_score > f_score:
            return "Back"
        if f_score > b_score:
            return "Face"
    has_f = any(t.get("side") == "Face" for t in transitions)
    has_b = any(t.get("side") == "Back" for t in transitions)
    if has_b and not has_f:
        return "Back"
    return "Face"


def _parse_action_test(teste_str):
    s = (teste_str or "").strip()
    if not s or s == "—":
        return {"tem_teste": False}
    for prof in ("Conhecimento", "Influência", "Observação", "Força", "Determinação"):
        if prof.lower() in s.lower():
            m_mod = re.search(r"([+\-−]\d+)", s)
            mod = 0
            if m_mod:
                mod = int(m_mod.group(1).replace("−", "-"))
            return {"tem_teste": True, "proficiencia": prof, "modificador": mod, "texto": s}
    return {"tem_teste": True, "texto": s}


def _collect_card_tts_from_ops(ops, archive):
    out = set()
    for op in ops:
        if isinstance(op.get("card_tts"), int):
            out.add(op["card_tts"])
        for cid in op.get("card_ids") or []:
            if isinstance(cid, int):
                out.add(cid)
        if isinstance(op.get("numero"), int) and op["numero"] in archive:
            out.add(int(archive[op["numero"]]))
    return sorted(out)


def _format_confirm_label(numero, side, ops):
    if not ops:
        return ""
    partes = []
    for op in ops:
        oid = op.get("op")
        if oid == "colocar_carta_codice":
            partes.append(f"colocar #{op.get('numero')}")
        elif oid == "virar_carta_codice":
            partes.append(f"virar #{op.get('numero')}")
        elif oid == "arquivar_carta_codice":
            partes.append(f"arquivar #{op.get('numero')}")
        elif oid == "embaralhar_carta_baralho" and op.get("numero"):
            partes.append(f"embaralhar #{op.get('numero')}")
        elif oid == "spawn_epico" and op.get("numero"):
            partes.append(f"invocar épico #{op.get('numero')}")
        elif oid == "spawn_monstro":
            partes.append(f"aparecer {op.get('alvo') or 'monstro'}")
        elif oid == "entregar_carta":
            partes.append(f"entregar {op.get('alvo') or op.get('nome') or 'carta'}")
        elif oid == "ler_verso_codice":
            partes.append(f"ler verso de #{op.get('numero')}")
        elif oid == "encerrar_partida":
            partes.append(str(op.get("desfecho") or "fim").upper())
    if not partes:
        return f"Confirmar #{numero} ({side})"
    resumo = ", ".join(partes[:4])
    if len(partes) > 4:
        resumo += f" (+{len(partes) - 4})"
    return f"Confirmar #{numero} ({side}): {resumo}"


def _classify_back_role(num, role, back_txt):
    low = (back_txt or "").lower()
    if role == "epico":
        return "monstro_epico"
    if role == "anexo":
        return "anexo_teste"
    if re.search(r"vocês vencem|os investigadores vencem|vitória", low):
        return "desfecho_vitoria"
    if re.search(r"vocês perdem|os investigadores perdem|derrotados|são devorados|o mundo acaba", low):
        return "desfecho_derrota"
    if role == "estado":
        return "estado_regras"
    if role == "global":
        return "regra_global"
    return "narrativo"


def compilar_codice_lado(num, reg, card_obj, archive, cards_by_num):
    face_txt = ((card_obj.get("sides") or {}).get("Face") or {}).get("text") or ""
    back_txt = ((card_obj.get("sides") or {}).get("Back") or {}).get("text") or ""
    role = reg.get("role") or ""
    transitions = list(reg.get("transitions") or [])
    externals = list(reg.get("externals") or [])
    choices = list(reg.get("choices") or [])
    actions = list(reg.get("actions") or [])

    # Atribuir side explícito a 100% de externals e actions
    ext_compiled = []
    for ex in externals:
        s = ex.get("side") or _infer_side_from_text(
            f"{ex.get('alvo', '')} {ex.get('detalhe', '')}", face_txt, back_txt, transitions
        )
        ec = dict(ex)
        ec["side"] = s
        ext_compiled.append((ec, _compile_external_op(ec, archive)))

    act_compiled = []
    for ai, ac in enumerate(actions, 1):
        s = ac.get("side") or _infer_side_from_text(
            f"{ac.get('espaco', '')} {ac.get('sucesso', '')}", face_txt, back_txt, transitions
        )
        t_info = _parse_action_test(ac.get("teste"))
        custo_txt = ac.get("custo") or ""
        custo_ops = []
        m_p = re.search(r"(\d+)\s*pistas?", custo_txt, re.I)
        if m_p:
            custo_ops.append({"op": "alterar_pista", "acao": "gastar", "quantidade": int(m_p.group(1)), "origem": "ficha"})
        elif "ação" in custo_txt.lower() or "acao" in custo_txt.lower():
            custo_ops.append({"op": "acao_extra", "acao": "consumir_acao", "quantidade": 1})
        suc_txt = ac.get("sucesso") or ""
        suc_ops = []
        for m_num in re.finditer(r"#(\d+)", suc_txt):
            alvo_n = int(m_num.group(1))
            if "arquiva" in suc_txt.lower():
                suc_ops.append(_op_cod("arquivar_carta_codice", alvo_n, archive, cards_by_num))
            elif "verso" in suc_txt.lower():
                suc_ops.append(_op_cod("ler_verso_codice", alvo_n, archive, cards_by_num))
            elif "vira" in suc_txt.lower() or alvo_n == num:
                suc_ops.append(_op_cod("virar_carta_codice", alvo_n, archive, cards_by_num))
            else:
                suc_ops.append(_op_cod("colocar_carta_codice", alvo_n, archive, cards_by_num))
        if not suc_ops and "vitória" in suc_txt.lower():
            suc_ops.append({"op": "encerrar_partida", "desfecho": "vitoria"})
        elif not suc_ops and "move" in suc_txt.lower():
            suc_ops.append({"op": "mover_investigador", "detalhe": suc_txt})
        elif not suc_ops and suc_txt and suc_txt != "—":
            suc_ops.append({"op": "registrar_efeito_passivo", "detalhe": suc_txt})

        falha_txt = ac.get("falha") or ""
        falha_ops = []
        if falha_txt and falha_txt != "—":
            falha_ops.append({"op": "sofrer_dano_horror" if ("dano" in falha_txt.lower() or "horror" in falha_txt.lower()) else "registrar_efeito_passivo", "detalhe": falha_txt})

        act_compiled.append({
            "id": f"act_{num}_{ai}",
            "side": s,
            "espaco": ac.get("espaco") or "",
            "custo": custo_txt,
            "custo_ops": custo_ops,
            "teste": t_info,
            "restricao": ac.get("restricao") or "",
            "sucesso_texto": suc_txt,
            "sucesso_ops": suc_ops,
            "falha_texto": falha_txt,
            "falha_ops": falha_ops,
            "rotulo": f"Ação #{num}: {ac.get('espaco') or 'Usar'}",
        })

    lados = {}
    for side in ("Face", "Back"):
        imediato_ops = []
        gatilhos_estado = []
        for ti, t in enumerate(transitions, 1):
            if t.get("side") != side:
                continue
            top = _compile_transition_op(t, archive, cards_by_num)
            gt = t.get("gatilho") or ""
            if gt in ("ao_virar", "entrada", "ao_resolver"):
                imediato_ops.append(top)
            else:
                gatilhos_estado.append({
                    "id": f"trg_{num}_{side}_{ti}",
                    "gatilho": gt,
                    "condicao_eval": _parse_condicao_eval(gt),
                    "ops": [top],
                    "rotulo": _format_confirm_label(num, side, [top]),
                })

        # Anexar externals relevantes à entrada/virada do lado
        for ec, eop in ext_compiled:
            if ec["side"] in (side, "Ambos"):
                if side == "Back" or role in ("encontro", "global", "capitulo", "estado", "local"):
                    if eop["op"] in ("entregar_carta", "spawn_monstro", "spawn_epico", "colocar_marcador", "alterar_mito", "modificar_mapa", "receber_condicao", "embaralhar_carta_baralho"):
                        imediato_ops.append(eop)
                    elif eop["op"] == "encerrar_partida" and side == "Back" and not any(o["op"] == "encerrar_partida" for o in imediato_ops):
                        imediato_ops.append(eop)

        # Classificar versos sem transições explícitas (35 cartas narrativas/desfecho/épico/anexo)
        papel_lado = role if side == "Face" else _classify_back_role(num, role, back_txt)
        if side == "Back" and not imediato_ops:
            if papel_lado == "desfecho_vitoria":
                imediato_ops.append({"op": "encerrar_partida", "desfecho": "vitoria"})
            elif papel_lado == "desfecho_derrota":
                imediato_ops.append({"op": "encerrar_partida", "desfecho": "derrota"})

        escolhas_lado = []
        for ch in choices:
            if ch.get("side") != side:
                continue
            ops_comp = []
            for opc in ch.get("opcoes") or []:
                passos_ops = []
                for tok in opc.get("passos") or []:
                    passos_ops.extend(_compile_choice_token(tok, archive, cards_by_num))
                row_op = {
                    "id": opc["id"],
                    "rotulo": opc.get("rotulo") or opc["id"],
                    "ops": passos_ops,
                }
                if opc.get("condicao"):
                    row_op["condicao"] = opc["condicao"]
                ops_comp.append(row_op)
            escolhas_lado.append({
                "id": ch["id"],
                "modo": ch.get("modo") or "grupo",
                "descricao": ch.get("descricao") or "",
                "opcoes": ops_comp,
            })

        acoes_lado = [a for a in act_compiled if a["side"] in (side, "Ambos")]
        all_ops = list(imediato_ops)
        for g in gatilhos_estado:
            all_ops.extend(g["ops"])
        for ch in escolhas_lado:
            for opc in ch["opcoes"]:
                all_ops.extend(opc["ops"])
        for a in acoes_lado:
            all_ops.extend(a["sucesso_ops"])

        prox_tts = _collect_card_tts_from_ops(all_ops, archive)
        lados[side] = {
            "papel": papel_lado,
            "ao_entrar_ou_virar": imediato_ops,
            "confirmacao_rotulo": _format_confirm_label(num, side, imediato_ops),
            "gatilhos_estado": gatilhos_estado,
            "escolhas": escolhas_lado,
            "acoes": acoes_lado,
            "proximas_cartas_tts": prox_tts,
        }

    ext_out_list = [ec for ec, _ in ext_compiled]
    return lados, ext_out_list, act_compiled


# ==================== 7. EXTRAÇÃO AUTOMÁTICA DE PASSIVOS GLOBAIS ====================

def extrair_modificadores_passivos_globais(abilities, world):
    """Extrai modificadores passivos de todas as 377 habilidades, 22 condições e 47 manchetes."""
    por_carta = {}
    hab_map = (abilities or {}).get("habilidades") or {}
    for hab in hab_map.values():
        tts_s = str(int(hab["tts"]))
        m = por_carta.setdefault(tts_s, {})
        for ef in hab.get("efeitos") or []:
            if not isinstance(ef, dict):
                continue
            et = ef.get("tipo")
            if et == "limite_concentracao":
                val = ef.get("quantidade")
                if isinstance(val, int):
                    m["limite_concentracao_bonus"] = m.get("limite_concentracao_bonus", 0) + val
                elif val:
                    m["limite_concentracao_regra"] = str(val)
            elif et == "mao_extra" and isinstance(ef.get("quantidade"), int):
                m["mao_extra"] = m.get("mao_extra", 0) + ef["quantidade"]
            elif et == "aumentar_vitrine" and isinstance(ef.get("quantidade"), int):
                m["aumentar_vitrine"] = m.get("aumentar_vitrine", 0) + ef["quantidade"]
            elif et == "desconto_item" and isinstance(ef.get("quantidade"), int):
                m["desconto_item"] = max(m.get("desconto_item", 0), ef["quantidade"])
            elif et == "imune_condicao" and ef.get("condicao"):
                lst = m.setdefault("imune_condicao", [])
                c_val = str(ef["condicao"])
                if c_val not in lst:
                    lst.append(c_val)
                    lst.sort()
            elif et == "regra_sucesso_especial":
                m["regra_sucesso_especial"] = True
            elif et == "seis_vale_dois_sucessos":
                m["seis_vale_dois_sucessos"] = True
            elif et == "dobrar_valor_concentracao":
                m["dobrar_valor_concentracao"] = True
            elif et == "impedir_acerto_contas":
                m["impedir_acerto_contas"] = True
            elif et == "ignorar_engajamento":
                m["ignorar_engajamento"] = True
            elif et == "bloquear_ativacao_monstro":
                m["bloquear_ativacao_monstro"] = True
            elif et == "modificar_proficiencia_base" and isinstance(ef.get("quantidade"), int):
                m["modificar_proficiencia_base"] = ef["quantidade"]
            elif et == "substituir_proficiencia":
                m["substituir_proficiencia"] = True

    if isinstance(world, dict):
        for tts_s, cond in (world.get("condicoes") or {}).items():
            for lado, spec in (cond.get("lados") or {}).items():
                for p in spec.get("passivo") or []:
                    if not isinstance(p, dict):
                        continue
                    pt = p.get("tipo")
                    m = por_carta.setdefault(str(int(tts_s)), {})
                    if pt == "custo_extra_remover_dado":
                        m["custo_extra_rerrolar"] = True
                    elif pt == "impedir_evadir_desengajar":
                        m["impedir_evadir_desengajar"] = True
                    elif pt == "impedir_receber_reputacao":
                        m["impedir_receber_reputacao"] = True
                    elif pt == "regra_sucesso_especial":
                        m["regra_sucesso_especial"] = True
                    elif pt == "limite_concentracao" and isinstance(p.get("quantidade"), int):
                        m["limite_concentracao_delta"] = p["quantidade"]
                    elif pt == "acao_extra" and isinstance(p.get("quantidade"), int):
                        m["acoes_extra"] = m.get("acoes_extra", 0) + p["quantidade"]
        for tts_s, man in (world.get("manchetes") or {}).items():
            for p in man.get("passivo") or []:
                if not isinstance(p, dict):
                    continue
                pt = p.get("tipo")
                m = por_carta.setdefault(str(int(tts_s)), {})
                if pt == "acrescimo_preco_vitrine" and isinstance(p.get("quantidade"), int):
                    m["acrescimo_preco_vitrine"] = p["quantidade"]
                elif pt == "reduzir_vida_maxima_todos" and isinstance(p.get("quantidade"), int):
                    m["reduzir_vida_maxima_todos"] = p["quantidade"]
                elif pt == "reduzir_vitrine" and isinstance(p.get("quantidade"), int):
                    m["reduzir_vitrine"] = p["quantidade"]
    return por_carta


def exportar_metadados_ir():
    """Exporta todas as tabelas canônicas validadas (0 None, 0 float)."""
    # Assertiva de integridade: todo valor de mapa deve existir em OPERACOES_CANONICAS
    for nome_mapa, mapa in (
        ("passos_codice_lua", MAPA_PASSOS_CODICE_LUA),
        ("efeitos_habilidade", MAPA_EFEITOS_HABILIDADE),
        ("custos_habilidade", MAPA_CUSTOS_HABILIDADE),
        ("passos_condicao", MAPA_PASSOS_CONDICAO),
        ("passos_manchete", MAPA_PASSOS_MANCHETE),
        ("passos_encontro", MAPA_PASSOS_ENCONTRO),
        ("espreitador_efeitos", MAPA_ESPREITADOR_EFEITOS),
        ("passos_monstro", MAPA_PASSOS_MONSTRO),
    ):
        for k, v in mapa.items():
            if v not in OPERACOES_CANONICAS:
                raise ValueError(f"[{nome_mapa}] {k!r} aponta para op desconhecida: {v!r}")

    return {
        "catalogo_operacoes": {k: dict(v) for k, v in sorted(OPERACOES_CANONICAS.items())},
        "eventos_janelas": {
            "eventos": {k: list(v) for k, v in sorted(EVENTOS_CANONICOS.items())},
            "aliases": dict(sorted(ALIASES_EVENTO.items())),
        },
        "pool_condicoes": {k: {"card_tts_pool": list(v["card_tts_pool"]), "lado_inicial": v["lado_inicial"], "oculta": v["oculta"]} for k, v in sorted(POOL_CONDICOES_TTS.items())},
        "mapas_canonicos": {
            "passos_codice_lua": dict(sorted(MAPA_PASSOS_CODICE_LUA.items())),
            "efeitos_habilidade": dict(sorted(MAPA_EFEITOS_HABILIDADE.items())),
            "custos_habilidade": dict(sorted(MAPA_CUSTOS_HABILIDADE.items())),
            "passos_condicao": dict(sorted(MAPA_PASSOS_CONDICAO.items())),
            "passos_manchete": dict(sorted(MAPA_PASSOS_MANCHETE.items())),
            "passos_encontro": dict(sorted(MAPA_PASSOS_ENCONTRO.items())),
            "espreitador_efeitos": dict(sorted(MAPA_ESPREITADOR_EFEITOS.items())),
            "passos_monstro": dict(sorted(MAPA_PASSOS_MONSTRO.items())),
        },
    }
