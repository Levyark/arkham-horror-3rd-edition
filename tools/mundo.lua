-- Motor universal do Bloco 1: 92 monstros, 22 condições e 47 manchetes.
-- Funções puras com paridade exata com server/world_engine.js.

local function mundoContem(lista, alvo)
    if type(lista) ~= "table" then return false end
    for _, v in ipairs(lista) do
        if v == alvo then return true end
    end
    return false
end

local PRESA_CONFIG = {
    maior_dinheiro={campo="dinheiro", modo="max"},
    menos_dano={campo="dano", modo="min"},
    maior_dano={campo="dano", modo="max"},
    maior_forca={campo="Força", modo="max"},
    menor_forca={campo="Força", modo="min"},
    menor_determinacao={campo="Determinação", modo="min"},
    maior_determinacao={campo="Determinação", modo="max"},
    menor_observacao={campo="Observação", modo="min"},
    maior_observacao={campo="Observação", modo="max"},
    menor_influencia={campo="Influência", modo="min"},
    maior_influencia={campo="Influência", modo="max"},
    menor_conhecimento={campo="Conhecimento", modo="min"},
    maior_conhecimento={campo="Conhecimento", modo="max"},
    mais_itens={campo="itens", modo="max"},
    mais_pistas={campo="pistas", modo="max"},
    mais_aliados={campo="aliados", modo="max"},
    mais_feiticos={campo="feiticos", modo="max"},
    mais_espolios={campo="espolios", modo="max"},
    mais_proximo={campo="distancia", modo="min"},
}

local function mundoEscolherPresa(criterio, investigadores)
    local cfg = PRESA_CONFIG[criterio]
    if not cfg then
        return {criterio="nenhuma", candidatos={}, empate=false}
    end
    if type(investigadores) ~= "table" or #investigadores == 0 then
        return {criterio=criterio, candidatos={}, empate=false}
    end
    local melhor = nil
    local cands = {}
    for _, inv in ipairs(investigadores) do
        local v = inv[cfg.campo] or 0
        if melhor == nil or (cfg.modo == "max" and v > melhor) or (cfg.modo == "min" and v < melhor) then
            melhor = v
            cands = {inv.id}
        elseif v == melhor then
            cands[#cands+1] = inv.id
        end
    end
    table.sort(cands, function(a, b) return tostring(a) < tostring(b) end)
    return {
        criterio=criterio,
        candidatos=cands,
        empate=(#cands > 1) and true or false,
    }
end

function M.mundo_resumo()
    return copia(base.mundo_resumo)
end

function M.monstro(tts)
    local m = base.mundo_monstros[tostring(tonumber(tts))]
    if not m then return nil, "Monstro desconhecido" end
    return copia(m)
end

function M.avaliar_monstro(tts, contexto)
    local m = base.mundo_monstros[tostring(tonumber(tts))]
    if not m then return nil, "Monstro desconhecido" end
    if type(contexto) ~= "table" or type(contexto.acao) ~= "string" then
        return nil, "Informe a ação do monstro"
    end
    local acao = contexto.acao
    local passos = {}
    local avisos = {}

    if acao == "calcular_vida" then
        if m.forma_face ~= "monstro" then
            return {tts=m.tts, forma_face=m.forma_face, vida_total=0, sanidade_aliado=m.sanidade_aliado}
        end
        local iniciais = contexto.iniciais
        if type(iniciais) ~= "number" or iniciais < 1 or iniciais > 6 or iniciais % 1 ~= 0 then
            return nil, "Informe iniciais entre 1 e 6"
        end
        return {
            tts=m.tts,
            forma_face=m.forma_face,
            vida_base=m.vida_base,
            elite=m.elite,
            iniciais=iniciais,
            vida_total=m.vida_base + m.elite * iniciais,
        }
    elseif acao == "aparecer" then
        passos[#passos+1] = {
            tipo="aparecer",
            destino=m.aparecimento,
            encoberto=(mundoContem(m.palavras_chave, "encoberto")) and true or false,
            enorme=(mundoContem(m.palavras_chave, "enorme")) and true or false,
            elusivo=(mundoContem(m.palavras_chave, "elusivo")) and true or false,
        }
        if m.aparecimento == "rua_mais_proxima_presa" and type(contexto.investigadores) == "table" then
            local presa = mundoEscolherPresa(m.ativacao.presa, contexto.investigadores)
            passos[#passos+1] = {tipo="definir_presa", criterio=presa.criterio, candidatos=presa.candidatos, empate=presa.empate}
        end
        if m.aparecimento == "especifico_cenario" then
            avisos[#avisos+1] = m.nome .. ": aparece apenas por instrução de cenário/códice."
        end
        return {tts=m.tts, acao=acao, destino=m.aparecimento, passos=passos, avisos=avisos}
    elseif acao == "escolher_presa" then
        return mundoEscolherPresa(m.ativacao.presa, contexto.investigadores)
    elseif acao == "ativar" then
        if contexto.preparado == false then
            passos[#passos+1] = {tipo="preparar_monstro"}
            return {tts=m.tts, acao=acao, passos=passos, avisos=avisos}
        end
        local enorme = mundoContem(m.palavras_chave, "enorme")
        local elusivo = mundoContem(m.palavras_chave, "elusivo")
        if contexto.engajado == true then
            passos[#passos+1] = {
                tipo="atacar",
                alvo=enorme and "todos_espaco" or "investigador_engajado",
                dano=m.dano,
                horror=m.horror,
            }
            for _, h in ipairs(m.habilidades) do
                if h.gatilho == "apos_ataque_monstro" then
                    passos[#passos+1] = copia(h)
                    avisos[#avisos+1] = h.aviso
                end
            end
        elseif m.ativacao.tipo == "cacador" then
            local presa = mundoEscolherPresa(m.ativacao.presa, contexto.investigadores)
            passos[#passos+1] = {
                tipo="mover_em_direcao",
                destino="presa",
                movimento=m.movimento,
                direto=(m.movimento_direto == true) and true or false,
                criterio=presa.criterio,
                candidatos=presa.candidatos,
                empate=presa.empate,
            }
            if not elusivo then
                passos[#passos+1] = {tipo="engajar", alvo=enorme and "todos_espaco" or "presa"}
            end
        elseif m.ativacao.tipo == "patrulheiro" then
            passos[#passos+1] = {
                tipo="mover_em_direcao",
                destino=m.ativacao.destino_patrulha,
                movimento=m.movimento,
                direto=(m.movimento_direto == true) and true or false,
            }
            if not elusivo then
                local presa = mundoEscolherPresa(m.ativacao.presa, contexto.investigadores)
                passos[#passos+1] = {tipo="engajar", alvo=enorme and "todos_espaco" or "investigador_espaco", criterio=presa.criterio, candidatos=presa.candidatos, empate=presa.empate}
            end
        elseif m.ativacao.tipo == "espreitador" then
            passos[#passos+1] = copia(m.ativacao.espreitador_efeito)
            avisos[#avisos+1] = m.ativacao.espreitador_efeito.texto
        end
        return {tts=m.tts, acao=acao, tipo_ativacao=m.ativacao.tipo, passos=passos, avisos=avisos}
    elseif acao == "evento" then
        local ev = contexto.evento
        if type(ev) ~= "string" then return nil, "Informe o nome do evento" end
        local bloqueado = false
        local motivo_bloqueio = ""
        if ev == "ao_exaurir" and (mundoContem(m.palavras_chave, "enorme") or mundoContem(m.palavras_chave, "implacavel")) then
            bloqueado = true
            motivo_bloqueio = mundoContem(m.palavras_chave, "enorme") and "enorme_nao_exaure" or "implacavel_nao_exaure"
        elseif ev == "ao_receber_dano_distancia" then
            if mundoContem(m.palavras_chave, "implacavel") then
                bloqueado = true
                motivo_bloqueio = "implacavel_imune_distancia"
            elseif mundoContem(m.palavras_chave, "perseguidor") then
                passos[#passos+1] = {tipo="mover_em_direcao", destino="atacante"}
                avisos[#avisos+1] = m.nome .. " (Perseguidor): move-se em direção ao atacante."
            end
        elseif ev == "apos_falhar_ataque" and mundoContem(m.palavras_chave, "retaliar") then
            passos[#passos+1] = {tipo="atacar", alvo="atacante", dano=m.dano, horror=m.horror}
            avisos[#avisos+1] = m.nome .. " (Retaliar): ataca o investigador que não causou dano."
        elseif ev == "apos_dano_monstro" and mundoContem(m.palavras_chave, "alimentar_se") then
            local qtd = contexto.dano or 1
            passos[#passos+1] = {tipo="curar_monstro", quantidade=qtd}
            avisos[#avisos+1] = m.nome .. " (Alimentar-se): recupera " .. tostring(qtd) .. " de vida."
        end
        for _, h in ipairs(m.habilidades) do
            if h.gatilho == ev then
                passos[#passos+1] = copia(h)
                avisos[#avisos+1] = h.aviso
            end
        end
        return {
            tts=m.tts,
            evento=ev,
            bloqueado=bloqueado and true or false,
            motivo_bloqueio=motivo_bloqueio,
            passos=passos,
            avisos=avisos,
        }
    end
    return nil, "Ação de monstro desconhecida"
end

function M.condicao(tts)
    local c = base.mundo_condicoes[tostring(tonumber(tts))]
    if not c then return nil, "Condição desconhecida" end
    return copia(c)
end

local function mundoResolverFaixa(faixas, sucessos)
    for _, f in ipairs(faixas) do
        if sucessos >= f.minimo and (f.maximo == nil or sucessos <= f.maximo) then
            return f
        end
    end
    return nil
end

function M.avaliar_condicao(tts, contexto)
    local c = base.mundo_condicoes[tostring(tonumber(tts))]
    if not c then return nil, "Condição desconhecida" end
    if type(contexto) ~= "table" or type(contexto.evento) ~= "string" then
        return nil, "Informe o evento da condição"
    end
    local lado = contexto.lado or c.lado_inicial
    local spec = c.lados[lado]
    if not spec then return nil, "Lado de condição inválido" end
    local ev = contexto.evento
    local passos = {}
    local avisos = {}
    local virar = ""
    local descartar = false

    if ev == "acerto_de_contas" and spec.acerto then
        local a = spec.acerto
        if a.tipo == "rolar_dado" then
            local qtd = (contexto.tem_bencao_sombria == true) and a.dados_com_bencao_sombria or a.dados
            if type(contexto.dados) == "table" and #contexto.dados > 0 then
                local disparou = false
                for _, d in ipairs(contexto.dados) do
                    if d == a.gatilho_virar then disparou = true end
                end
                if disparou then
                    virar = "Face"
                    passos[#passos+1] = {tipo="virar_carta", destino="Face"}
                    avisos[#avisos+1] = "Pacto Obscuro: rolou 1 — vire a carta e resolva a dívida!"
                else
                    avisos[#avisos+1] = "Pacto Obscuro: salvo nesta fase do Mito."
                end
            else
                passos[#passos+1] = {tipo="rolar_dado", quantidade=qtd, nao_e_teste=true, aceita_voz_mensageiro=true}
                avisos[#avisos+1] = a.aviso
            end
        elseif a.tipo == "virar_carta" then
            virar = a.destino
            passos[#passos+1] = {tipo="virar_carta", destino=a.destino}
            avisos[#avisos+1] = a.aviso
        elseif a.tipo == "teste_faixas" then
            if contexto.sucessos ~= nil then
                local fx = mundoResolverFaixa(a.faixas, contexto.sucessos)
                if fx then
                    for _, p in ipairs(fx.passos) do
                        passos[#passos+1] = copia(p)
                        if p.tipo == "virar_carta" then virar = p.destino end
                        if p.tipo == "descartar_carta" then descartar = true end
                    end
                    avisos[#avisos+1] = fx.aviso
                end
            else
                passos[#passos+1] = {tipo="testar", proficiencia=a.proficiencia, modificador=a.modificador}
                avisos[#avisos+1] = a.aviso
            end
        elseif a.tipo == "descartar_exceto_fase_virada" then
            if contexto.virada_nesta_fase == true then
                avisos[#avisos+1] = "Assustado: não resolve na fase em que foi virada."
            else
                descartar = true
                passos[#passos+1] = {tipo="descartar_carta"}
                avisos[#avisos+1] = a.aviso
            end
        end
    elseif ev == "ao_virar" then
        if spec.ao_virar then
            for _, p in ipairs(spec.ao_virar) do
                passos[#passos+1] = copia(p)
                if p.tipo == "descartar_carta" then descartar = true end
            end
            avisos[#avisos+1] = spec.aviso
        elseif spec.tipo == "teste_faixas" then
            passos[#passos+1] = {tipo="testar", proficiencia=spec.teste.proficiencia, modificador=spec.teste.modificador}
            avisos[#avisos+1] = spec.aviso
        end
    elseif ev == "ao_resolver_faixa" and spec.tipo == "teste_faixas" then
        if type(contexto.sucessos) ~= "number" then return nil, "Informe sucessos" end
        local fx = mundoResolverFaixa(spec.faixas, contexto.sucessos)
        if fx then
            for _, p in ipairs(fx.passos) do
                passos[#passos+1] = copia(p)
                if p.tipo == "descartar_carta" then descartar = true end
            end
            avisos[#avisos+1] = fx.aviso
        end
    elseif ev == "passivo" then
        for _, p in ipairs(spec.passivo) do passos[#passos+1] = copia(p) end
    elseif spec.gatilhos and spec.gatilhos[ev] then
        local g = spec.gatilhos[ev]
        local aplica = true
        if ev == "ao_receber_condicao" and g.condicao ~= nil and contexto.condicao ~= g.condicao then
            aplica = false
        elseif ev == "ao_comprar_mito" and g.fichas ~= nil and not mundoContem(g.fichas, contexto.ficha_mito) then
            aplica = false
        elseif ev == "fim_turno" and g.requer_sem_condicao ~= nil and contexto.tem_fatigado == true then
            aplica = false
        end
        if aplica then
            for _, p in ipairs(g.passos) do
                passos[#passos+1] = copia(p)
                if p.tipo == "virar_carta" then virar = p.destino end
                if p.tipo == "descartar_carta" then descartar = true end
            end
            avisos[#avisos+1] = g.aviso
        end
    end

    return {
        tts=c.tts,
        grupo=c.grupo,
        lado=lado,
        titulo=spec.titulo,
        oculta=(c.oculta == true) and true or false,
        evento=ev,
        passos=passos,
        avisos=avisos,
        virar=virar,
        descartar=descartar and true or false,
    }
end

function M.manchete(tts)
    local h = base.mundo_manchetes[tostring(tonumber(tts))]
    if not h then return nil, "Manchete desconhecida" end
    return copia(h)
end

function M.avaliar_manchete(tts, contexto)
    local h = base.mundo_manchetes[tostring(tonumber(tts))]
    if not h then return nil, "Manchete desconhecida" end
    local ctx = type(contexto) == "table" and contexto or {}
    local ev = ctx.evento or "ao_revelar"
    local passos = {}
    local escolhas = {}
    local avisos = {}
    local teste_info = {}

    if ev == "passivo" then
        for _, p in ipairs(h.passivo) do passos[#passos+1] = copia(p) end
        if #passos > 0 then avisos[#avisos+1] = h.aviso end
    elseif ev == "antes_adquirir_item" and h.tts == 589907 then
        teste_info = copia(h.teste)
        avisos[#avisos+1] = h.aviso
    elseif ev == "acerto_de_contas" and h.acerto then
        local a = h.acerto
        if a.tipo == "pista_ou_perdicao_explosao" then
            local perd = (ctx.perdicoes_carta or 0) + 1
            escolhas = {
                {id="pista", label="Gastar 1 pista e descartar rumor", passos={{tipo="gastar_pista_coletivo", quantidade=1}, {tipo="descartar_rumor"}}},
                {id="perdicao", label="Colocar 1 perdição na carta", passos=(perd >= a.limite_perdicoes) and copia(a.ao_atingir) or {{tipo="colocar_perdicao_carta", total=perd}}},
            }
        elseif a.tipo == "todos_testam_depois_pista" then
            passos[#passos+1] = {tipo="todos_testam", proficiencia=a.proficiencia, modificador=a.modificador, falha=copia(a.falha)}
            passos[#passos+1] = {tipo="opcional_descartar_pista", quantidade=1}
        elseif a.tipo == "monstro_ou_cancelar" then
            escolhas = {
                {id="monstro", label="Fazer aparecer 1 monstro", passos=copia(a.efeito)},
                {id="cancelar", label="Sofrer 1 dano e 1 horror para cancelar", passos={{tipo="sofrer_dano_horror_coletivo", dano=1, horror=1}}},
            }
        elseif a.tipo == "dano_descartar_rumor" then
            escolhas = {
                {id="descartar", label="Sofrer 3 danos e descartar rumor", passos={{tipo="sofrer_dano_coletivo", quantidade=3}, {tipo="descartar_rumor"}}},
                {id="manter", label="Manter rumor no códice", passos={}},
            }
        end
        avisos[#avisos+1] = a.aviso
    elseif ev == "apos_teste" then
        if h.categoria == "teste_evitar" then
            local suc = ctx.sucessos or 0
            local sofrer = h.teste.base - suc
            if sofrer < 0 then sofrer = 0 end
            passos[#passos+1] = {tipo=(h.teste.evitar == "horror" and "sofrer_horror" or "sofrer_dano"), quantidade=sofrer}
            avisos[#avisos+1] = h.nome .. ": evitar " .. tostring(suc) .. "; sofrer " .. tostring(sofrer) .. "."
        elseif #h.faixas > 0 then
            local fx = mundoResolverFaixa(h.faixas, ctx.sucessos or 0)
            if fx then
                for _, p in ipairs(fx.passos) do passos[#passos+1] = copia(p) end
                avisos[#avisos+1] = fx.aviso
            end
        end
    elseif ev == "apos_rolar_dado" and h.tts == 589908 then
        local d = ctx.dado or 0
        passos[#passos+1] = {tipo="dividir_dano_horror", total=d}
        avisos[#avisos+1] = "Para que continuar?: divida " .. tostring(d) .. " entre dano e horror."
    else
        -- ao_revelar
        if h.categoria == "escolha_ou_custo" then
            escolhas = copia(h.escolhas)
        elseif h.categoria == "condicional" then
            local cond = h.passos[1]
            local aplica = false
            if cond.tipo == "se_possui_pista" then aplica = ((ctx.pistas or 0) >= cond.minimo)
            elseif cond.tipo == "se_vizinhanca_pistas" then aplica = ((ctx.vizinhanca_pistas or 0) >= cond.minimo)
            elseif cond.tipo == "se_sem_perdicao_espaco" then aplica = ((ctx.espaco_perdicao or 0) == 0)
            elseif cond.tipo == "se_monstros_vizinhanca" then aplica = ((ctx.vizinhanca_monstros or 0) >= cond.minimo)
            end
            if aplica then
                for _, p in ipairs(cond.entao) do passos[#passos+1] = copia(p) end
            end
        elseif h.categoria == "contagem" then
            local ct = h.passos[1]
            local n = 0
            if ct.fonte == "pistas_vizinhanca" then n = ctx.vizinhanca_pistas or 0
            elseif ct.fonte == "perdicao_espaco" then n = ctx.espaco_perdicao or 0
            elseif ct.fonte == "monstros_vizinhanca" then n = ctx.vizinhanca_monstros or 0
            end
            if n > 0 then
                passos[#passos+1] = {tipo=ct.efeito, quantidade=n}
            end
        elseif h.categoria == "por_cada_possuido" then
            local pc = h.passos[1]
            local qtd = 0
            if pc.tipo_carta == "Feitiço" then qtd = ctx.feiticos or 0
            elseif pc.tipo_carta == "Item" then qtd = ctx.itens or 0
            elseif pc.tipo_carta == "Pista" then qtd = ctx.pistas or 0
            end
            if qtd > 0 then
                passos[#passos+1] = {tipo="resolver_por_unidade", tipo_carta=pc.tipo_carta, quantidade=qtd, senao_sofrer=pc.senao_sofrer}
            end
        else
            for _, p in ipairs(h.passos) do passos[#passos+1] = copia(p) end
        end
        if h.teste then teste_info = copia(h.teste) end
        avisos[#avisos+1] = h.aviso
    end

    return {
        tts=h.tts,
        categoria=h.categoria,
        rumor=(h.rumor == true) and true or false,
        evento=ev,
        passos=passos,
        escolhas=escolhas,
        teste=teste_info,
        avisos=avisos,
    }
end
