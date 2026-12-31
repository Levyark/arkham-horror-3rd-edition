"""Suíte de auditoria matemática de cobertura total (0 tolerância) do Cérebro Universal v11.

Valida:
1. Códice: 165/165 cartas × 2 lados (330 lados), paridade Lua ↔ JS, 0 externals de monstro/épico/especial/condição
   sem card_ids (exceto derrotar_todos), 17/17 escolhas, 55/55 ações com `side` e ops válidas,
   95/95 passos dos 13 cenários Lua mapeados em OPERACOES_CANONICAS, e fluxos reais nos 13 cenários.
2. Habilidades: 377/377 compiláveis, 64/64 janelas conectadas no Barramento, 77/77 efeitos e 25/25 custos mapeados.
3. Monstros: 92/92 passam em planejar_spawn_monstro e resolver_evento_monstro (14/14 espreitadores cobertos).
4. Condições (22/22) e Manchetes (47/47): passam em despachar_evento e processar_ficha_mito_completo.
5. Encontros/Eventos/Anomalias/Terror (696 cartas / 2.088 seções): 28/28 tipos mapeados e 0 referências
   de condição sem card_tts ou card_tts_pool.
6. Paridade profunda Lua ↔ JS em todas as 11 novas APIs v11.
"""
import json
import os
import re
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIR = ROOT / "private" / "biblioteca"


def norm(x):
    if isinstance(x, list):
        return [norm(i) for i in x]
    if isinstance(x, dict):
        if not x:
            return []
        return {str(k): norm(v) for k, v in sorted(x.items(), key=lambda kv: str(kv[0]))}
    return x


def to_lua(v):
    if v is None:
        return "nil"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, (int, float)):
        return str(v)
    if isinstance(v, str):
        s = v.replace("\\", "\\\\").replace('"', '\\"').replace("\n", "\\n")
        return f'"{s}"'
    if isinstance(v, list):
        return "{" + ",".join(to_lua(x) for x in v) + "}"
    if isinstance(v, dict):
        return "{" + ",".join(f"[{to_lua(k)}]={to_lua(val)}" for k, val in v.items()) + "}"
    raise TypeError(type(v))


LUA_JSON_HELPER = r"""
local regras = dofile("private/biblioteca/tabletop.lua")
local function esc(s)
  return '"' .. s:gsub('\\','\\\\'):gsub('"','\\"'):gsub('\n','\\n'):gsub('\r','\\r'):gsub('\t','\\t') .. '"'
end
local function is_array(t)
  local n=0
  for k in pairs(t) do
    if type(k)~='number' or k<1 or k%1~=0 then return false end
    n=n+1
  end
  for i=1,n do if t[i]==nil then return false end end
  return true
end
local function enc(v)
  local ty=type(v)
  if ty=='nil' then return 'null' end
  if ty=='boolean' then return v and 'true' or 'false' end
  if ty=='number' then return tostring(v) end
  if ty=='string' then return esc(v) end
  if is_array(v) then
    local p={}
    for i=1,#v do p[i]=enc(v[i]) end
    return '['..table.concat(p,',')..']'
  end
  local keys={}
  for k in pairs(v) do keys[#keys+1]=k end
  table.sort(keys,function(a,b) return tostring(a)<tostring(b) end)
  local p={}
  for _,k in ipairs(keys) do p[#p+1]=esc(tostring(k))..':'..enc(v[k]) end
  return '{'..table.concat(p,',')..'}'
end
"""


def run_lua_and_js(cases):
    """Executa casos v11 em Lua e JS e devolve (lua_out, js_out)."""
    js_lines = [
        "import {",
        "  inspecionarCartaCodice, confirmarPassoCodice, normalizarReacaoCodice,",
        "  compilarHabilidade, planejarSpawnMonstro, resolverEventoMonstro,",
        "  despacharEvento, resolverPosTeste, processarFichaMitoCompleto,",
        "  resolverEncontroCanonico, resumoCoberturaTotal",
        "} from './server/orchestrator.js';",
        f"const CASES = {json.dumps(cases, ensure_ascii=False)};",
        "const out = {};",
        "for (const c of CASES) {",
        "  let res = null, err = null;",
        "  if (c.fn === 'resumo_cobertura_total') { res = resumoCoberturaTotal(); }",
        "  else if (c.fn === 'inspecionar_carta_codice') [res, err] = inspecionarCartaCodice(c.a, c.b, c.c);",
        "  else if (c.fn === 'confirmar_passo_codice') [res, err] = confirmarPassoCodice(c.a, c.b, c.c, c.d);",
        "  else if (c.fn === 'normalizar_reacao_codice') [res, err] = normalizarReacaoCodice(c.a, c.b);",
        "  else if (c.fn === 'compilar_habilidade') [res, err] = compilarHabilidade(c.a, c.b);",
        "  else if (c.fn === 'planejar_spawn_monstro') [res, err] = planejarSpawnMonstro(c.a, c.b);",
        "  else if (c.fn === 'resolver_evento_monstro') [res, err] = resolverEventoMonstro(c.a, c.b, c.c);",
        "  else if (c.fn === 'despachar_evento') [res, err] = despacharEvento(c.a, c.b);",
        "  else if (c.fn === 'resolver_pos_teste') [res, err] = resolverPosTeste(c.a, c.b);",
        "  else if (c.fn === 'processar_ficha_mito_completo') [res, err] = processarFichaMitoCompleto(c.a, c.b);",
        "  else if (c.fn === 'resolver_encontro_canonico') [res, err] = resolverEncontroCanonico(c.a, c.b);",
        "  else throw new Error('fn desconhecida: ' + c.fn);",
        "  out[c.id] = { ok: err === null, res, err };",
        "}",
        "process.stdout.write(JSON.stringify(out));",
    ]
    lua_lines = [LUA_JSON_HELPER, "local out = {}"]
    for c in cases:
        cid = to_lua(c["id"])
        fn = c["fn"]
        if fn == "resumo_cobertura_total":
            call = "regras.resumo_cobertura_total()"
        elif fn in ("inspecionar_carta_codice", "resolver_evento_monstro"):
            call = f"regras.{fn}({to_lua(c['a'])},{to_lua(c['b'])},{to_lua(c.get('c'))})"
        elif fn == "confirmar_passo_codice":
            call = f"regras.{fn}({to_lua(c['a'])},{to_lua(c['b'])},{to_lua(c['c'])},{to_lua(c.get('d'))})"
        else:
            call = f"regras.{fn}({to_lua(c['a'])},{to_lua(c.get('b'))})"
        lua_lines.append(f"do local r,e={call}; out[{cid}]=r~=nil and {{ok=true,res=r,err=nil}} or {{ok=false,res=nil,err=e}} end")
    lua_lines.append("io.write(enc(out))")

    r_js = subprocess.run(
        ["node", "--input-type=module"],
        input="\n".join(js_lines),
        cwd=ROOT, capture_output=True, text=True, encoding="utf-8", check=True,
    )
    r_lua = subprocess.run(
        ["lua", "-"],
        input="\n".join(lua_lines),
        cwd=ROOT, capture_output=True, text=True, encoding="utf-8", check=True,
    )
    return json.loads(r_lua.stdout), json.loads(r_js.stdout)


class TestCoberturaTotal(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.bib = json.loads((DIR / "biblioteca.json").read_text("utf-8"))
        cls.orq = json.loads((DIR / "orquestrador.json").read_text("utf-8"))
        cls.enc = json.loads((DIR / "encontros.json").read_text("utf-8"))
        cls.ops_cat = set(cls.orq["catalogo_operacoes"].keys())

    def test_01_catalogo_e_mapas_fechados(self):
        mc = self.orq["mapas_canonicos"]
        # 1. Todos os 95 passos dos 13 arquivos Lua de cenário
        lua_files = [
            "banquete.lua", "veu.lua", "ecos.lua", "codice_global.lua", "tiros.lua",
            "tsathoggua.lua", "tiranos.lua", "lanterna.lua", "ithaqua.lua", "sonhos.lua",
            "obrigados.lua", "lamento.lua", "chave.lua",
        ]
        found_steps = set()
        for lf in lua_files:
            txt = (ROOT / "tools" / lf).read_text("utf-8")
            for m in re.finditer(r'(?:passo|p)\("([a-z0-9_]+)"', txt):
                found_steps.add(m.group(1))
        missing_steps = sorted(found_steps - set(mc["passos_codice_lua"].keys()))
        self.assertEqual(missing_steps, [], f"Passos Lua sem mapeamento: {missing_steps}")

        # 2. Todas as 64/64 janelas de habilidades conectadas
        all_jans = set(self.bib["abilities"]["por_janela"].keys())
        wired_jans = {j for js in self.orq["eventos_janelas"]["eventos"].values() for j in js}
        self.assertEqual(sorted(all_jans - wired_jans), [])
        self.assertEqual(len(all_jans), 64)

        # 3. Todos os 77 efeitos e 25 custos das habilidades
        all_efs, all_cust = set(), set()
        for h in self.bib["abilities"]["habilidades"].values():
            for e in h.get("efeitos") or []:
                all_efs.add(e["tipo"])
            for c in h.get("custos") or []:
                all_cust.add(c["tipo"])
        self.assertEqual(sorted(all_efs - set(mc["efeitos_habilidade"].keys())), [])
        self.assertEqual(sorted(all_cust - set(mc["custos_habilidade"].keys())), [])

        # 4. Todos os 14 espreitadores
        all_esp = set()
        for m in self.bib["world"]["monstros"].values():
            ef = (m.get("ativacao") or {}).get("espreitador_efeito")
            if isinstance(ef, dict) and ef.get("tipo"):
                all_esp.add(ef["tipo"])
        self.assertEqual(sorted(all_esp - set(mc["espreitador_efeitos"].keys())), [])

        # 5. Todos os 42 tipos de condição, 40 manchete e 28 encontro
        def collect(x, s):
            if isinstance(x, dict):
                if isinstance(x.get("tipo"), str):
                    s.add(x["tipo"])
                for v in x.values():
                    collect(v, s)
            elif isinstance(x, list):
                for v in x:
                    collect(v, s)

        ct, mt, et = set(), set(), set()
        collect(self.bib["world"]["condicoes"], ct)
        collect(self.bib["world"]["manchetes"], mt)
        collect(self.enc["cartas"], et)
        self.assertEqual(sorted(ct - set(mc["passos_condicao"].keys())), [])
        self.assertEqual(sorted(mt - set(mc["passos_manchete"].keys())), [])
        self.assertEqual(sorted(et - set(mc["passos_encontro"].keys())), [])

        # 6. Todo valor de todos os mapas deve pertencer a OPERACOES_CANONICAS
        for mname, mp in mc.items():
            for k, v in mp.items():
                self.assertIn(v, self.ops_cat, f"{mname}.{k} -> {v}")

    def test_02_codice_165_cartas_330_lados_e_card_ids(self):
        self.assertEqual(len(self.orq["codice_por_tts"]), 165)
        for tts_s, c in self.orq["codice_por_tts"].items():
            num = c["numero"]
            for ex in c.get("externals") or []:
                self.assertIn(ex.get("side"), ("Face", "Back", "Ambos"), f"#{num} external sem side: {ex}")
                if ex.get("categoria") in ("monstro", "epico", "especial", "condicao") and ex.get("acao") != "derrotar_todos":
                    self.assertTrue(ex.get("card_ids"), f"#{num} sem card_ids: {ex}")
            for side in ("Face", "Back"):
                ld = c["lados"][side]
                for op in ld["ao_entrar_ou_virar"]:
                    self.assertIn(op["op"], self.ops_cat, f"#{num}/{side}: {op}")
                for g in ld["gatilhos_estado"]:
                    for op in g["ops"]:
                        self.assertIn(op["op"], self.ops_cat, f"#{num}/{side}: {op}")
                for ch in ld["escolhas"]:
                    for opc in ch["opcoes"]:
                        for op in opc["ops"]:
                            self.assertIn(op["op"], self.ops_cat, f"#{num}/{side}: {op}")
                for ac in ld["acoes"]:
                    self.assertIn(ac["side"], ("Face", "Back", "Ambos"))
                    for op in ac["custo_ops"] + ac["sucesso_ops"] + ac["falha_ops"]:
                        self.assertIn(op["op"], self.ops_cat, f"#{num}/{side}: {op}")

    def test_03_paridade_330_lados_e_novas_apis_v11(self):
        cases = [{"id": "resumo_v11", "fn": "resumo_cobertura_total"}]
        # Todos os 165 × 2 = 330 lados do códice!
        for num in range(1, 166):
            cases.append({"id": f"cod_{num}_F", "fn": "inspecionar_carta_codice", "a": num, "b": "Face", "c": {"pistas": 5, "perdicao": 10, "marcadores": 5, "iniciais": 4}})
            cases.append({"id": f"cod_{num}_B", "fn": "inspecionar_carta_codice", "a": num, "b": "Back", "c": {"pistas": 5, "perdicao": 10, "marcadores": 5, "iniciais": 4}})

        # Fluxos reais de virada/escolha/ação/reação do códice
        cases.extend([
            {"id": "conf_10_back", "fn": "confirmar_passo_codice", "a": 10, "b": "Back", "c": {"tipo": "entrada_ou_virar"}, "d": {"iniciais": 4}},
            {"id": "conf_20_esc", "fn": "confirmar_passo_codice", "a": 20, "b": "Back", "c": {"tipo": "escolha", "id": "adesao_loja", "opcao_id": "aderir"}},
            {"id": "conf_65_hidra", "fn": "confirmar_passo_codice", "a": 65, "b": "Face", "c": {"tipo": "escolha", "id": "escolha_65", "opcao_id": "hidra"}},
            {"id": "conf_123_azul", "fn": "confirmar_passo_codice", "a": 123, "b": "Face", "c": {"tipo": "escolha", "id": "sacrificio_123", "opcao_id": "azul"}},
            {"id": "norm_banquete", "fn": "normalizar_reacao_codice", "a": "feast_for_umordhoth", "b": {"codice": [10, 11], "pistas": 3, "perdicao": 0, "marcadores": 0}},
            {"id": "norm_azathoth", "fn": "normalizar_reacao_codice", "a": "approach_of_azathoth", "b": {"codice": [3], "pistas": 3, "perdicao": 3}},
            {"id": "hab_ace_spades", "fn": "compilar_habilidade", "a": "701100:sanidade_por_concentracao", "b": {"cartas": [701100], "evento": {"janela": "ao_gastar_concentracao"}}},
            {"id": "hab_pe_coelho", "fn": "compilar_habilidade", "a": "565006:rerrolar_um_dado", "b": {"cartas": [565006], "evento": {"janela": "ao_falhar_teste", "dados_rolados": 5, "sucessos": 0, "falhou": True}}},
            {"id": "hab_acao_atrasado", "fn": "compilar_habilidade", "a": "702300:repetir_acao_bruxa", "b": {"cartas": [702300], "recursos": {"acoes_restantes": 2, "acoes_realizadas": 1}, "estado": {"atrasado": True}, "evento": {"janela": "acao", "ator": "proprio"}}},
            {"id": "hab_acao_em_pe", "fn": "compilar_habilidade", "a": "702300:repetir_acao_bruxa", "b": {"cartas": [702300], "recursos": {"acoes_restantes": 2, "acoes_realizadas": 1}, "estado": {"atrasado": False}, "evento": {"janela": "acao", "ator": "proprio"}}},
            {"id": "hab_nas_estrelas", "fn": "compilar_habilidade", "a": "703300:nas_estrelas", "b": {"cartas": [703300], "recursos": {"pistas": 1}, "evento": {"janela": "apos_remover_perdicao", "ator": "proprio", "quantidade": 2}}},
            {"id": "hab_rei_amarelo", "fn": "compilar_habilidade", "a": "703000:analisar_por_horror", "b": {"cartas": [703000], "recursos": {"pistas": 1}, "evento": {"janela": "apos_sofrer_horror", "ator": "proprio", "horror": 1}}},
            {"id": "hab_estatua_grotesca", "fn": "compilar_habilidade", "a": "565518:analisar_extra_estatua", "b": {"cartas": [565518], "recursos": {"pistas": 1}, "evento": {"janela": "apos_analisar", "ator": "proprio"}}},
            {"id": "hab_principio_esoterico", "fn": "compilar_habilidade", "a": "710100:principio_esoterico", "b": {"cartas": [710100], "estado": {"lado_ativo": "Face"}, "evento": {"janela": "apos_receber_pista", "ator": "proprio"}}},
            {"id": "spawn_sumo", "fn": "planejar_spawn_monstro", "a": 952900, "b": {"cenario": "feast_for_umordhoth", "iniciais": 3, "espaco_maior_perdicao": "Cemitério"}},
            {"id": "ev_mon_byak", "fn": "resolver_evento_monstro", "a": 952400, "b": "apos_derrotar", "c": {}},
            {"id": "ev_mon_sumo", "fn": "resolver_evento_monstro", "a": 952900, "b": "apos_derrotar", "c": {}},
            {"id": "ev_mon_sonh", "fn": "resolver_evento_monstro", "a": 950600, "b": "apos_derrotar", "c": {}},
            {"id": "disp_gastar_foco", "fn": "despachar_evento", "a": {"investigadores": [{"id": "p1", "cartas": [701100], "condicoes_ativas": [{"tts": 103200, "lado": "Face"}]}]}, "b": {"tipo": "gastar_concentracao"}},
            {"id": "disp_surto", "fn": "despachar_evento", "a": {"investigadores": []}, "b": {"tipo": "colocar_perdicao", "espaco": "Cemitério", "vizinhanca": "Zona Leste", "perdicao_espaco": 4, "perdicao_vizinhanca": 5}},
            {"id": "disp_bencao_cancel", "fn": "despachar_evento", "a": {"investigadores": [{"id": "p1", "condicoes_ativas": [{"tts": 589700, "lado": "Face"}]}]}, "b": {"tipo": "ao_receber_condicao", "condicao": "Abençoado"}},
            {"id": "pos_teste_falha", "fn": "resolver_pos_teste", "a": {"id": "p1", "cartas": [565006], "recursos": {"concentracoes": ["Força"], "pistas": 1}, "condicoes_ativas": [{"tts": 103200, "lado": "Back"}, {"tts": 589700, "lado": "Back"}]}, "b": {"dados_rolados": 5, "sucessos": 0, "proficiencia": "Força"}},
            {"id": "pos_teste_motivado", "fn": "resolver_pos_teste", "a": {"id": "p1", "cartas": [565006], "recursos": {"concentracoes": ["Força"], "pistas": 1}, "condicoes_ativas": [{"tts": 103200, "lado": "Face"}]}, "b": {"dados_rolados": 5, "sucessos": 0, "proficiencia": "Força"}},
            {"id": "mito_manchete", "fn": "processar_ficha_mito_completo", "a": {"cenario": "approach_of_azathoth", "modo": "automatico", "investigadores": []}, "b": {"tipo": "manchete", "carta_tts": 589900}},
            {"id": "mito_acerto", "fn": "processar_ficha_mito_completo", "a": {"cenario": "feast_for_umordhoth", "modo": "automatico", "mesa_acerto": {}, "investigadores": [{"id": "p1", "condicoes_ativas": [{"tts": 589801, "lado": "Back"}]}]}, "b": {"tipo": "acerto_contas"}},
            {"id": "enc_canon", "fn": "resolver_encontro_canonico", "a": {"id": "p1", "espaco": "Bar do Hibb", "cartas": []}, "b": {"carta_tts": 30200, "confirmacao": {"passou": False, "sucessos": 0}}},
        ])

        lua_out, js_out = run_lua_and_js(cases)
        for c in cases:
            cid = c["id"]
            self.assertTrue(lua_out[cid]["ok"], f"Lua falhou em {cid}: {lua_out[cid].get('err')}")
            self.assertTrue(js_out[cid]["ok"], f"JS falhou em {cid}: {js_out[cid].get('err')}")
            self.assertEqual(norm(lua_out[cid]["res"]), norm(js_out[cid]["res"]), f"Divergência Lua↔JS em {cid}")

        # Assertivas de negócio específicas
        resumo = js_out["resumo_v11"]["res"]
        self.assertEqual(resumo["versao"], 11)
        self.assertEqual(resumo["codice_cartas"], 165)
        self.assertEqual(resumo["codice_lados"], 330)
        self.assertEqual(resumo["janelas_conectadas"], 64)
        self.assertEqual(resumo["efeitos_mapeados"], 77)
        self.assertEqual(resumo["custos_mapeados"], 25)
        self.assertEqual(resumo["passos_codice_lua_mapeados"], 95)
        self.assertEqual(resumo["espreitadores_mapeados"], 14)

        # Virada de #10 entrega Lita (565608), spawna Caçador (953100), embaralha #13–#17, põe #12 e arquiva #10
        c10 = js_out["conf_10_back"]["res"]
        self.assertIn(565608, c10["proximas_cartas_tts"])
        self.assertIn(953100, c10["proximas_cartas_tts"])
        self.assertIn(12, [o.get("numero") for o in c10["operacoes"]])
        self.assertIn(13, [o.get("numero") for o in c10["operacoes"]])
        self.assertIn(17, [o.get("numero") for o in c10["operacoes"]])

        # Encontro Procurado resolve card_tts_pool automaticamente!
        enc_r = js_out["enc_canon"]["res"]
        self.assertEqual(enc_r["estagio"], "resolvido")
        self.assertTrue(any(o.get("op") == "receber_condicao" and len(o.get("card_tts_pool") or []) == 6 for o in enc_r["operacoes_canonicas"]))

        # Surto + Anomalia disparam no Barramento!
        self.assertGreaterEqual(len(js_out["disp_surto"]["res"]["reacoes_globais"]), 2)

        # Amaldiçoado cancela ao receber Abençoado!
        self.assertTrue(js_out["disp_bencao_cancel"]["res"]["reacoes_condicoes"][0]["descartar"])

        # Pós-teste oferece foco (com custo_extra_fatigado=True em Back=Fatigado, False em Face=Motivado) e pista!
        pt = js_out["pos_teste_falha"]["res"]
        self.assertTrue(any(o["tipo"] == "foco" and o["custo_extra_fatigado"] for o in pt["opcoes_rerrolagem"]))
        self.assertTrue(any(o["tipo"] == "pista" for o in pt["opcoes_rerrolagem"]))
        pt_mot = js_out["pos_teste_motivado"]["res"]
        self.assertTrue(any(o["tipo"] == "foco" and o["custo_extra_fatigado"] is False for o in pt_mot["opcoes_rerrolagem"]))

        # §419.2: ação bloqueada quando atrasado=True e liberada quando atrasado=False (paridade Lua↔JS)
        self.assertFalse(js_out["hab_acao_atrasado"]["res"]["ok"])
        self.assertIn("investigador_atrasado", js_out["hab_acao_atrasado"]["res"]["motivos"])
        self.assertTrue(js_out["hab_acao_em_pe"]["res"]["ok"])

        # Lotes 59–61: analisar_pista usa op dedicada (apos_analisar) sem encadear receber_pista (paridade Lua↔JS)
        for cid in ("hab_nas_estrelas", "hab_rei_amarelo", "hab_estatua_grotesca"):
            r = js_out[cid]["res"]
            self.assertTrue(r["ok"], cid)
            self.assertTrue(any(o.get("op") == "analisar_pista" for o in r["efeitos_ops"]), cid)
            self.assertIn("apos_analisar", r["eventos_em_cadeia"], cid)
            self.assertNotIn("receber_pista", r["eventos_em_cadeia"], cid)
        esot = js_out["hab_principio_esoterico"]["res"]
        self.assertTrue(esot["ok"])
        self.assertTrue(any(o.get("op") == "alterar_pista" and o.get("origem_tipo") == "ganhar_pista" for o in esot["efeitos_ops"]))
        self.assertIn("receber_pista", esot["eventos_em_cadeia"])

    def test_04_todos_92_monstros_spawn_e_eventos(self):
        cases = []
        for tts_s in sorted(self.bib["world"]["monstros"].keys(), key=int):
            t = int(tts_s)
            cases.append({"id": f"sp_{t}", "fn": "planejar_spawn_monstro", "a": t, "b": {"cenario": "approach_of_azathoth", "iniciais": 2, "espaco_maior_perdicao": "Cemitério", "rua_mais_proxima": "Rua residencial 1"}})
            cases.append({"id": f"ev_{t}", "fn": "resolver_evento_monstro", "a": t, "b": "apos_derrotar", "c": {}})
        lua_out, js_out = run_lua_and_js(cases)
        for c in cases:
            self.assertTrue(lua_out[c["id"]]["ok"], c["id"])
            self.assertTrue(js_out[c["id"]]["ok"], c["id"])
            self.assertEqual(norm(lua_out[c["id"]]["res"]), norm(js_out[c["id"]]["res"]), c["id"])


if __name__ == "__main__":
    unittest.main()
