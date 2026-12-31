-- Motor universal de habilidades e avisos das 306 cartas (paridade exata com server/abilities_engine.js).
-- Funções puras: nunca modificam as tabelas de entrada.

local function habContem(lista, alvo)
    if type(lista) ~= "table" then return false end
    for _, v in ipairs(lista) do
        if v == alvo then return true end
    end
    return false
end

local function habCopiaLista(lista)
    local out = {}
    if type(lista) == "table" then
        for i, v in ipairs(lista) do out[i] = copia(v) end
    end
    return out
end

local function habNormalizarCartas(contexto)
    local mapa = {}
    local ordem = {}
    local function adicionar(item)
        local obj
        if type(item) == "number" then
            obj = {tts=item, lado="Face", dano=0, horror=0, associada=false, dinheiro_carta=0, concentracoes_carta=0}
        elseif type(item) == "table" and item.tts ~= nil then
            obj = {
                tts=tonumber(item.tts),
                lado=item.lado or "Face",
                dano=item.dano or 0,
                horror=item.horror or 0,
                associada=(item.associada == true) and true or false,
                dinheiro_carta=item.dinheiro_carta or 0,
                concentracoes_carta=item.concentracoes_carta or 0,
            }
        else
            return
        end
        if obj.tts and not mapa[obj.tts] then
            mapa[obj.tts] = obj
            ordem[#ordem+1] = obj.tts
        end
    end
    if type(contexto.cartas) == "table" then
        for _, item in ipairs(contexto.cartas) do adicionar(item) end
    end
    if contexto.investigador ~= nil then
        adicionar(tonumber(contexto.investigador))
    end
    table.sort(ordem)
    return mapa, ordem
end

local function habContarTipoImpresso(mapa, ordem, prefixo, exceto)
    local total = 0
    for _, tts in ipairs(ordem) do
        if tts ~= exceto then
            local c = base.habilidades_cartas[tostring(tts)]
            if c and c.atributos and type(c.atributos.tipo_impresso) == "string" then
                if c.atributos.tipo_impresso:sub(1, #prefixo) == prefixo then
                    total = total + 1
                end
            end
        end
    end
    return total
end

local function habContarTraco(mapa, ordem, traco)
    local total = 0
    for _, tts in ipairs(ordem) do
        local c = base.habilidades_cartas[tostring(tts)]
        if c and c.atributos and habContem(c.atributos.tracos, traco) then
            total = total + 1
        end
    end
    return total
end

local function habAtorCompativel(exigido, atual)
    if exigido == "proprio" then return atual == "proprio" end
    if exigido == "outro" then
        return atual == "outro_espaco" or atual == "outro_vizinhanca" or atual == "outro_distante"
    end
    if exigido == "proprio_ou_espaco" or exigido == "qualquer_espaco" then
        return atual == "proprio" or atual == "outro_espaco"
    end
    if exigido == "outro_espaco" then return atual == "outro_espaco" end
    if exigido == "outro_vizinhanca" then
        return atual == "outro_espaco" or atual == "outro_vizinhanca"
    end
    if exigido == "qualquer_vizinhanca" then
        return atual == "proprio" or atual == "outro_espaco" or atual == "outro_vizinhanca"
    end
    if exigido == "qualquer_mapa" then return true end
    return atual == exigido
end

local function habNormalizarRecursos(ctx, mapa, ordem)
    local r = type(ctx.recursos) == "table" and ctx.recursos or {}
    local tem_peter = mapa[43100] ~= nil
    local conc = type(r.concentracoes) == "table" and r.concentracoes or {}
    local itens_pos = r.itens_possuidos
    if itens_pos == nil then itens_pos = habContarTipoImpresso(mapa, ordem, "Item", nil) end
    local itens_desc = r.itens_descartaveis
    if itens_desc == nil then itens_desc = habContarTipoImpresso(mapa, ordem, "Item", 992700) end
    local tomos_pos = r.tomos_possuidos
    if tomos_pos == nil then tomos_pos = habContarTraco(mapa, ordem, "Tomo") end
    local feiticos_pos = r.feiticos_possuidos
    if feiticos_pos == nil then feiticos_pos = habContarTipoImpresso(mapa, ordem, "Feitiço", nil) end
    local aliados_pos = r.aliados_possuidos
    if aliados_pos == nil then aliados_pos = habContarTipoImpresso(mapa, ordem, "Aliad", nil) end -- Aliado ou Aliada (36900)
    local maos_max = r.maos_max
    if maos_max == nil then maos_max = 2 + (tem_peter and 1 or 0) end
    local maos_usadas = r.maos_usadas
    if maos_usadas == nil then
        if r.maos_livres ~= nil then
            maos_usadas = math.max(0, maos_max - r.maos_livres)
        else
            maos_usadas = 0
        end
    end
    return {
        dinheiro=r.dinheiro or 0,
        pistas=r.pistas or 0,
        espolios=r.espolios or 0,
        concentracoes=conc,
        vida=r.vida ~= nil and r.vida or 6,
        vida_max=r.vida_max ~= nil and r.vida_max or 6,
        sanidade=r.sanidade ~= nil and r.sanidade or 6,
        sanidade_max=r.sanidade_max ~= nil and r.sanidade_max or 6,
        maos_usadas=maos_usadas,
        maos_max=maos_max,
        acoes_restantes=r.acoes_restantes ~= nil and r.acoes_restantes or 2,
        acoes_realizadas=r.acoes_realizadas or 0,
        itens_possuidos=itens_pos,
        itens_descartaveis=itens_desc,
        tomos_possuidos=tomos_pos,
        feiticos_possuidos=feiticos_pos,
        aliados_possuidos=aliados_pos,
    }
end

local function habNormalizarEstado(ctx, rec, mapa, ordem)
    local e = type(ctx.estado) == "table" and ctx.estado or {}
    local lim_conc = e.limite_concentracao
    if lim_conc == nil then
        lim_conc = 2
        if ctx.investigador ~= nil then
            local inv = base.habilidades_cartas[tostring(tonumber(ctx.investigador))]
            if inv and inv.atributos and inv.atributos.limite_concentracao ~= nil then
                local lc = inv.atributos.limite_concentracao
                if type(lc) == "number" then lim_conc = lc
                elseif lc == "feiticos" then lim_conc = rec.feiticos_possuidos
                elseif lc == "aliados" then lim_conc = rec.aliados_possuidos
                elseif lc == "itens" then lim_conc = rec.itens_possuidos
                elseif lc == "ilimitado" then lim_conc = 999
                end
            end
        end
        if mapa[703200] then lim_conc = lim_conc + 1 end
        if mapa[565610] then lim_conc = lim_conc + 1 end
        if mapa[565618] then lim_conc = lim_conc + 1 end
        if mapa[43200] then lim_conc = lim_conc + 1 end
    end
    return {
        engajado=(e.engajado == true) and true or false,
        atrasado=(e.atrasado == true) and true or false,
        condicoes=type(e.condicoes) == "table" and e.condicoes or {},
        vizinhanca=e.vizinhanca or "",
        cidade=e.cidade or "",
        em_rua=(e.em_rua == true) and true or false,
        em_encontro_rua=(e.em_encontro_rua == true) and true or false,
        unico_na_vizinhanca=(e.unico_na_vizinhanca == true) and true or false,
        espaco_perdicao=e.espaco_perdicao or 0,
        restam_perdicoes_espaco=e.restam_perdicoes_espaco,
        mapa_perdicao=(e.mapa_perdicao == true) and true or false,
        vizinhanca_pistas=e.vizinhanca_pistas or 0,
        espaco_monstros=e.espaco_monstros or 0,
        espaco_monstro_nao_epico=(e.espaco_monstro_nao_epico == true) and true or false,
        espaco_ou_adjacente_monstros=e.espaco_ou_adjacente_monstros or 0,
        adjacente_monstros=e.adjacente_monstros or 0,
        vizinhanca_monstro_humano_nao_epico=(e.vizinhanca_monstro_humano_nao_epico == true) and true or false,
        vizinhanca_monstro_nao_epico=(e.vizinhanca_monstro_nao_epico == true) and true or false,
        mapa_monstros=e.mapa_monstros or 0,
        vitrine_itens=e.vitrine_itens or 0,
        vitrine_item_ate_2=(e.vitrine_item_ate_2 == true) and true or false,
        vitrine_item_comum=(e.vitrine_item_comum == true) and true or false,
        outros_investigadores_mapa=e.outros_investigadores_mapa or 0,
        outros_investigadores_espaco=e.outros_investigadores_espaco or 0,
        espaco_com_arma=(e.espaco_com_arma == true) and true or false,
        primeira_fase_acao=(e.primeira_fase_acao == true) and true or false,
        limite_concentracao=lim_conc,
        nao_possui_pacto=(e.nao_possui_pacto ~= false) and true or false,
    }
end

local function habUsoAtual(usos, escopo, id)
    if type(usos) ~= "table" then return 0 end
    local bucket = usos[escopo]
    if type(bucket) ~= "table" then return 0 end
    return bucket[id] or 0
end

local function habAvaliar(h, carta_spec, estado_carta, ctx, mapa, rec, est, ev)
    local motivos = {}
    local janela = ev.janela
    if not habContem(h.janelas, janela) then
        motivos[#motivos+1] = "janela_incompativel"
        return false, motivos, {}
    end

    -- Guia §419.2: enquanto estiver atrasado, não pode realizar ações (pula a próxima ação para levantar)
    if janela == "acao" and est.atrasado == true then
        motivos[#motivos+1] = "investigador_atrasado"
    end

    -- Restrição Mano a Mano (Nathaniel Cho 993000)
    if mapa[993000] and h.tts ~= 993200 then
        local eh_arma = habContem(carta_spec.atributos.tracos, "Arma")
        local req_atq = h.prerequisitos.tipo_acao == "atacar" or habContem(h.janelas, "ao_atacar") or habContem(h.janelas, "antes_atacar")
        if eh_arma and req_atq then
            motivos[#motivos+1] = "arma_bloqueada_nathaniel"
        end
    end

    -- Limite de uso (compartilhado para Cortina de Fumaça de Dexter RE 711600)
    local usos = ctx.usos
    local lim = h.limite
    if lim.tipo ~= "ilimitado" and lim.tipo ~= "capacidade_carta" and lim.tipo ~= "por_evento" and lim.maximo > 0 then
        local usado = habUsoAtual(usos, lim.escopo, h.id)
        if h.tts == 711600 and lim.escopo == "rodada" then
            usado = usado + habUsoAtual(usos, "rodada", h.id == "711600:cortina_de_fumaca_substituir" and "711600:cortina_de_fumaca_rerrolar" or "711600:cortina_de_fumaca_substituir")
        end
        if usado >= lim.maximo then
            motivos[#motivos+1] = "limite_atingido"
        end
    end

    -- Pré-requisitos (ordem determinística por chave ordenada)
    local pkeys = {}
    for k in pairs(h.prerequisitos) do pkeys[#pkeys+1] = k end
    table.sort(pkeys)
    local ator = ev.ator or "proprio"
    local attrs = carta_spec.atributos
    local cap_dano = (attrs.vida or 0) - (estado_carta.dano or 0)
    local cap_horror = (attrs.sanidade or 0) - (estado_carta.horror or 0)
    local maos_livres = rec.maos_max - rec.maos_usadas
    local faces_arr = nil
    if type(ev.faces) == "table" then
        faces_arr = {}
        for _, fv in ipairs(ev.faces) do
            if type(fv) == "number" then faces_arr[#faces_arr+1] = fv end
        end
    end
    local dados_rol = ev.dados_rolados
    if dados_rol == nil then dados_rol = faces_arr ~= nil and #faces_arr or 0 end
    local limiar_ef = type(ev.limiar) == "number" and ev.limiar or (type(ev.threshold) == "number" and ev.threshold or 5)
    local suc = ev.sucessos
    local falhou_ef = false
    if ev.falhou ~= nil then falhou_ef = (ev.falhou == true)
    elseif dados_rol > 0 and suc ~= nil then falhou_ef = (suc == 0) end
    local passou_ef = false
    if ev.passou ~= nil then passou_ef = (ev.passou == true)
    elseif suc ~= nil then passou_ef = (suc >= 1) end
    local tem_dado_falha_ef = false
    if ev.tem_dado_falha ~= nil then
        tem_dado_falha_ef = (ev.tem_dado_falha == true)
    elseif faces_arr ~= nil then
        for _, fv in ipairs(faces_arr) do
            if fv < limiar_ef then tem_dado_falha_ef = true; break end
        end
    else
        tem_dado_falha_ef = (dados_rol > (suc or 0))
    end
    local dado_menor_6_ef = false
    if ev.dado_menor_que_6 ~= nil then
        dado_menor_6_ef = (ev.dado_menor_que_6 == true)
    elseif faces_arr ~= nil then
        for _, fv in ipairs(faces_arr) do
            if fv < 6 then dado_menor_6_ef = true; break end
        end
    else
        dado_menor_6_ef = (dados_rol > 0 and (falhou_ef or (suc or 0) < dados_rol))
    end
    local rolou_um_ef = false
    if ev.rolou_um ~= nil then
        rolou_um_ef = (ev.rolou_um == true)
    elseif faces_arr ~= nil then
        for _, fv in ipairs(faces_arr) do
            if fv == 1 then rolou_um_ef = true; break end
        end
    end

    for _, pk in ipairs(pkeys) do
        local pv = h.prerequisitos[pk]
        local ok = true
        if pk == "lado_ativo" then ok = (estado_carta.lado == pv)
        elseif pk == "associada" then ok = (estado_carta.associada == pv)
        elseif pk == "ator_evento" then ok = habAtorCompativel(pv, ator)
        elseif pk == "proficiencia" then
            if type(pv) == "table" then ok = habContem(pv, ev.proficiencia)
            else ok = (ev.proficiencia == pv) end
        elseif pk == "proficiencia_diferente" then
            ok = (ev.proficiencia ~= nil and ev.proficiencia ~= pv)
        elseif pk == "proficiencia_concentrada" then
            ok = (ev.proficiencia ~= nil and habContem(rec.concentracoes, ev.proficiencia))
        elseif pk == "tipo_acao" then
            if type(pv) == "table" then ok = habContem(pv, ev.tipo_acao)
            else ok = (ev.tipo_acao == pv) end
        elseif pk == "teste_falhou" then ok = (falhou_ef == pv)
        elseif pk == "teste_passou" then ok = (passou_ef == pv)
        elseif pk == "sucessos_min" then ok = ((suc or 0) >= pv)
        elseif pk == "rolou_um" then ok = (rolou_um_ef == pv)
        elseif pk == "dado_menor_que_6" then ok = (dado_menor_6_ef == pv)
        elseif pk == "dados_min" then ok = (dados_rol >= pv)
        elseif pk == "tem_dado_falha" then ok = (tem_dado_falha_ef == pv)
        elseif pk == "engajado" then ok = (est.engajado == pv)
        elseif pk == "permite_engajado" then ok = true
        elseif pk == "atrasado" then ok = (est.atrasado == pv)
        elseif pk == "condicao" then ok = habContem(est.condicoes, pv)
        elseif pk == "sem_condicao" then ok = not habContem(est.condicoes, pv)
        elseif pk == "condicao_recebida" then ok = (ev.condicao_recebida == pv)
        elseif pk == "dinheiro_max" then ok = (rec.dinheiro <= pv)
        elseif pk == "sem_concentracao_restante" then ok = (#rec.concentracoes == 0)
        elseif pk == "no_limite_concentracao" then ok = (#rec.concentracoes >= est.limite_concentracao)
        elseif pk == "possui_concentracao_proficiencia" then ok = habContem(rec.concentracoes, pv)
        elseif pk == "possui_pista" then ok = ((rec.pistas >= 1) == pv)
        elseif pk == "pistas_ou_vizinhanca_min" then ok = ((rec.pistas + est.vizinhanca_pistas) >= pv)
        elseif pk == "vizinhanca_pistas_min" then ok = (est.vizinhanca_pistas >= pv)
        elseif pk == "espaco_perdicao_min" then ok = (est.espaco_perdicao >= pv)
        elseif pk == "restam_perdicoes_espaco" then ok = (est.restam_perdicoes_espaco == pv)
        elseif pk == "mapa_perdicao" then ok = (est.mapa_perdicao == pv)
        elseif pk == "vizinhanca" then
            if type(pv) == "table" then ok = habContem(pv, est.vizinhanca)
            else ok = (est.vizinhanca == pv) end
        elseif pk == "cidade" then
            if type(pv) == "table" then ok = habContem(pv, est.cidade)
            else ok = (est.cidade == pv) end
        elseif pk == "em_rua" then ok = (est.em_rua == pv)
        elseif pk == "em_encontro_rua" then ok = (ev.em_encontro_rua == pv or est.em_encontro_rua == pv)
        elseif pk == "unico_na_vizinhanca" then ok = (est.unico_na_vizinhanca == pv)
        elseif pk == "espaco_monstros_min" then ok = (est.espaco_monstros >= pv)
        elseif pk == "espaco_monstro_nao_epico" then ok = (est.espaco_monstro_nao_epico == pv)
        elseif pk == "espaco_ou_adjacente_monstros_min" then ok = (est.espaco_ou_adjacente_monstros >= pv)
        elseif pk == "adjacente_monstros_min" then ok = (est.adjacente_monstros >= pv)
        elseif pk == "vizinhanca_monstro_humano_nao_epico" then ok = (est.vizinhanca_monstro_humano_nao_epico == pv)
        elseif pk == "vizinhanca_monstro_nao_epico" then ok = (est.vizinhanca_monstro_nao_epico == pv)
        elseif pk == "mapa_monstros_min" then ok = (est.mapa_monstros >= pv)
        elseif pk == "monstro_epico" then ok = ((ev.monstro_epico == true) == pv)
        elseif pk == "monstro_elite" then ok = ((ev.monstro_elite == true) == pv)
        elseif pk == "monstro_humano" then ok = ((ev.monstro_humano == true) == pv)
        elseif pk == "monstro_subtipo" then ok = (ev.monstro_subtipo == pv)
        elseif pk == "monstro_espolio" then ok = ((ev.monstro_espolio == true) == pv)
        elseif pk == "monstro_preparado" then ok = ((ev.monstro_preparado == true) == pv)
        elseif pk == "dano_min" then ok = ((ev.dano or 0) >= pv)
        elseif pk == "horror_min" then ok = ((ev.horror or 0) >= pv)
        elseif pk == "nao_direto" then ok = (((ev.direto == true) == false) == pv)
        elseif pk == "alvo_esta_carta" then
            if ev.alvo_tts ~= nil then ok = (tonumber(ev.alvo_tts) == h.tts)
            else ok = ((ev.alvo_esta_carta == true) == pv) end
        elseif pk == "dano_ou_espolio_no_feitico" then ok = ((ev.dano_ou_espolio_no_feitico == true) == pv)
        elseif pk == "ficha_mito" then ok = (ev.ficha_mito == pv)
        elseif pk == "na_ficha_cenario" then ok = ((ev.na_ficha_cenario == true) == pv)
        elseif pk == "quantidade_min" then ok = ((ev.quantidade or 0) >= pv)
        elseif pk == "espacos_movidos_min" then ok = ((ev.espacos_movidos or 0) >= pv)
        elseif pk == "gastou_dinheiro_min" then ok = ((ev.gastou_dinheiro or 0) >= pv)
        elseif pk == "mao_livre" then ok = ((maos_livres >= 2) == pv)
        elseif pk == "vitrine_item_ate_2" then ok = (est.vitrine_item_ate_2 == pv)
        elseif pk == "vitrine_item_comum" then ok = (est.vitrine_item_comum == pv)
        elseif pk == "vitrine_itens_min" then ok = (est.vitrine_itens >= pv)
        elseif pk == "acoes_realizadas_min" then ok = (rec.acoes_realizadas >= pv)
        elseif pk == "primeira_fase_acao" then ok = (est.primeira_fase_acao == pv)
        elseif pk == "outros_investigadores_mapa_min" then ok = (est.outros_investigadores_mapa >= pv)
        elseif pk == "outros_investigadores_espaco_min" then ok = (est.outros_investigadores_espaco >= pv)
        elseif pk == "espaco_com_arma" then ok = (est.espaco_com_arma == pv)
        elseif pk == "concentracoes_carta_min" then ok = ((estado_carta.concentracoes_carta or 0) >= pv)
        elseif pk == "carta_tipo_descartada" then ok = (ev.carta_tipo_descartada == pv)
        elseif pk == "nao_possui_pacto" then ok = (est.nao_possui_pacto == pv)
        elseif pk == "capacidade_dano_min" then ok = (cap_dano >= pv)
        elseif pk == "capacidade_horror_min" then ok = (cap_horror >= pv)
        elseif pk == "dano_carta_min" then ok = ((estado_carta.dano or 0) >= pv)
        elseif pk == "horror_carta_min" then ok = ((estado_carta.horror or 0) >= pv)
        elseif pk == "tem_dano_ou_horror" then ok = (((estado_carta.dano or 0) > 0 or (estado_carta.horror or 0) > 0) == pv)
        end
        if not ok then
            motivos[#motivos+1] = "prerequisito:" .. pk
        end
    end

    -- Custos
    local custos_aplicados = {}
    local permite_engajado = (h.prerequisitos.permite_engajado == true)
    local tem_agnes = mapa[700100] ~= nil
    local livro_pronto = mapa[89500] ~= nil and habUsoAtual(usos, "rodada", "89500:evitar_horror_livro") == 0

    for _, cu in ipairs(h.custos) do
        local ct = cu.tipo
        local qtd = cu.quantidade or 0
        if cu.extra_por == "aliados_possuidos" then
            qtd = qtd + rec.aliados_possuidos
        end
        local cok = true
        if ct == "acao" or ct == "acao_substituicao" then
            if rec.acoes_restantes < qtd then
                cok = false
            elseif est.engajado and not permite_engajado then
                motivos[#motivos+1] = "engajado_bloqueia_acao"
            end
        elseif ct == "maos" then
            cok = (maos_livres >= qtd)
        elseif ct == "dinheiro" then
            cok = (rec.dinheiro >= qtd)
        elseif ct == "espolio" then
            cok = (rec.espolios >= qtd)
        elseif ct == "pista" then
            cok = (rec.pistas >= qtd)
        elseif ct == "concentracao" then
            if cu.proficiencia ~= nil then
                cok = habContem(rec.concentracoes, cu.proficiencia)
            else
                cok = (#rec.concentracoes >= qtd)
            end
        elseif ct == "horror" or ct == "horror_direto" then
            cok = (rec.sanidade >= qtd)
        elseif ct == "custo_horror_feitico" then
            local paga_san = (rec.sanidade + rec.espolios >= qtd)
            local paga_vida = tem_agnes and (rec.vida + rec.espolios >= qtd)
            cok = (paga_san or paga_vida or livro_pronto)
        elseif ct == "dano" or ct == "dano_direto" then
            cok = (rec.vida >= qtd)
        elseif ct == "dano_carta" then
            cok = (cap_dano >= qtd)
        elseif ct == "horror_carta" then
            cok = (cap_horror >= qtd)
        elseif ct == "descartar_item" then
            cok = (rec.itens_descartaveis >= qtd)
        elseif ct == "descartar_item_ou_feitico" then
            cok = ((rec.itens_possuidos + rec.feiticos_possuidos) >= qtd)
        elseif ct == "descartar_tomo" then
            cok = (qtd == 0) or (rec.tomos_possuidos >= qtd)
        elseif ct == "descartar_vitrine" then
            cok = (est.vitrine_itens >= qtd)
        elseif ct == "ficar_atrasado" then
            cok = (not est.atrasado)
        elseif ct == "remover_dado" then
            cok = ((ev.dados_rolados or 0) >= qtd + 1)
        elseif ct == "rerrolar_sucesso" then
            cok = ((ev.sucessos or 0) >= qtd)
        end
        if not cok then
            motivos[#motivos+1] = "custo_insuficiente:" .. ct
        end
        local item_c = copia(cu)
        item_c.quantidade = qtd
        custos_aplicados[#custos_aplicados+1] = item_c
    end

    return (#motivos == 0) and true or false, motivos, custos_aplicados
end

function M.habilidades_resumo()
    return copia(base.habilidades_resumo)
end

function M.habilidades_carta(tts)
    local c = base.habilidades_cartas[tostring(tonumber(tts))]
    if not c then return nil, "Carta sem especificação de habilidades" end
    local res = copia(c)
    local lista = {}
    for i, aid in ipairs(res.habilidades) do
        lista[i] = copia(base.habilidades_lista[aid])
    end
    res.detalhes = lista
    return res
end

function M.habilidades_janela(janela)
    local ids = base.habilidades_janelas[janela]
    if not ids then return {} end
    local out = {}
    for i, aid in ipairs(ids) do
        out[i] = copia(base.habilidades_lista[aid])
    end
    return out
end

function M.avisos(contexto)
    if type(contexto) ~= "table" or type(contexto.evento) ~= "table" or type(contexto.evento.janela) ~= "string" then
        return nil, "Informe o evento e a janela"
    end
    local mapa, ordem = habNormalizarCartas(contexto)
    local rec = habNormalizarRecursos(contexto, mapa, ordem)
    local est = habNormalizarEstado(contexto, rec, mapa, ordem)
    local ev = contexto.evento
    local incluir_ind = (contexto.incluir_indisponiveis == true)
    local disponiveis = {}
    local indisponiveis = {}
    local total_avaliadas = 0

    for _, tts in ipairs(ordem) do
        local c = base.habilidades_cartas[tostring(tts)]
        if c then
            for _, aid in ipairs(c.habilidades) do
                local h = base.habilidades_lista[aid]
                if h and habContem(h.janelas, ev.janela) then
                    total_avaliadas = total_avaliadas + 1
                    local ok, motivos, custos_ap = habAvaliar(h, c, mapa[tts], contexto, mapa, rec, est, ev)
                    if ok then
                        disponiveis[#disponiveis+1] = {
                            id=h.id,
                            tts=h.tts,
                            nome_carta=h.nome_carta,
                            nome_habilidade=h.nome_habilidade,
                            lado=h.lado,
                            categoria=h.categoria,
                            opcional=(h.opcional == true) and true or false,
                            limite=copia(h.limite),
                            custos=custos_ap,
                            efeitos=copia(h.efeitos),
                            aviso=h.aviso,
                        }
                    elseif incluir_ind then
                        indisponiveis[#indisponiveis+1] = {
                            id=h.id,
                            tts=h.tts,
                            nome_carta=h.nome_carta,
                            nome_habilidade=h.nome_habilidade,
                            motivos=motivos,
                        }
                    end
                end
            end
        end
    end

    local resp = {
        janela=ev.janela,
        total_avaliadas=total_avaliadas,
        disponiveis=disponiveis,
    }
    if incluir_ind then
        resp.indisponiveis = indisponiveis
    end
    return resp
end

function M.ativar_habilidade(id, contexto)
    if type(id) ~= "string" then return nil, "Informe o identificador da habilidade" end
    local h = base.habilidades_lista[id]
    if not h then return nil, "Habilidade desconhecida" end
    if type(contexto) ~= "table" or type(contexto.evento) ~= "table" or type(contexto.evento.janela) ~= "string" then
        return nil, "Informe o evento e a janela"
    end
    local mapa, ordem = habNormalizarCartas(contexto)
    if not mapa[h.tts] then
        return {ok=false, id=id, motivos={"carta_ausente"}}
    end
    local c = base.habilidades_cartas[tostring(h.tts)]
    local rec = habNormalizarRecursos(contexto, mapa, ordem)
    local est = habNormalizarEstado(contexto, rec, mapa, ordem)
    local ok, motivos, custos_ap = habAvaliar(h, c, mapa[h.tts], contexto, mapa, rec, est, contexto.evento)
    if not ok then
        return {ok=false, id=id, motivos=motivos}
    end
    return {
        ok=true,
        id=h.id,
        tts=h.tts,
        nome_carta=h.nome_carta,
        nome_habilidade=h.nome_habilidade,
        opcional=(h.opcional == true) and true or false,
        custos_aplicados=custos_ap,
        efeitos=copia(h.efeitos),
        registrar_uso={escopo=h.limite.escopo, id=h.id},
        aviso=h.aviso,
    }
end
