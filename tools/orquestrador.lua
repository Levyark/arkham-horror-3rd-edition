-- Orquestrador Universal de Fluxo (Fase 1): cola os 4 motores universais
-- (Códice, Habilidades, Bloco 1 e Bloco 2) em 2 modos: "manual" e "automatico".
-- Paridade JSON profunda 100% com server/orchestrator.js.

local FASE_PROXIMA = {
    acoes="monstros",
    monstros="encontros",
    encontros="mito",
    mito="acoes",
}

local FASE_JANELA = {
    acoes="inicio_turno",
    monstros="ao_ativar_monstro",
    encontros="fase_encontros",
    mito="ao_comprar_mito",
}

local function orqSortUniqueNums(lista)
    local seen = {}
    local out = {}
    for _, v in ipairs(lista) do
        if type(v) == "number" and not seen[v] then
            seen[v] = true
            out[#out+1] = v
        end
    end
    table.sort(out)
    return out
end

local function orqSortStrings(lista)
    local out = {}
    for i, v in ipairs(lista) do out[i] = v end
    table.sort(out, function(a, b) return tostring(a) < tostring(b) end)
    return out
end

local function orqMergeEvento(base_ev, extra)
    local ev = copia(type(base_ev) == "table" and base_ev or {})
    if type(extra) == "table" then
        for k, v in pairs(extra) do
            if ev[k] == nil then ev[k] = copia(v) end
        end
    end
    return ev
end

local function orqExecutarGatilhos(contexto)
    local ctx = type(contexto) == "table" and contexto or {}
    local base_ev = type(ctx.evento) == "table" and copia(ctx.evento) or {}
    if base_ev.janela == nil and type(ctx.janela) == "string" then
        base_ev.janela = ctx.janela
    end
    if type(base_ev.janela) ~= "string" then
        return nil, "Informe o evento e a janela"
    end
    local janela = base_ev.janela
    local alvos = {}
    if type(ctx.investigadores) == "table" then
        for _, inv in ipairs(ctx.investigadores) do
            alvos[#alvos+1] = inv
        end
    elseif ctx.investigador ~= nil or type(ctx.cartas) == "table" then
        alvos[1] = ctx
    end
    table.sort(alvos, function(a, b)
        return tostring(a.id or "atual") < tostring(b.id or "atual")
    end)

    local por_inv = {}
    local destaques_raw = {}
    local total_avisos = 0
    for _, inv in ipairs(alvos) do
        local inv_ctx = {
            investigador=inv.investigador,
            cartas=copia(inv.cartas or {}),
            recursos=copia(inv.recursos or {}),
            estado=copia(inv.estado or {}),
            usos=copia(inv.usos or {}),
            evento=orqMergeEvento(inv.evento, base_ev),
        }
        if ctx.incluir_indisponiveis == true then
            inv_ctx.incluir_indisponiveis = true
        end
        local av, err = M.avisos(inv_ctx)
        if not av then return nil, err end
        local disp = av.disponiveis or {}
        total_avisos = total_avisos + #disp
        for _, h in ipairs(disp) do
            destaques_raw[#destaques_raw+1] = h.tts
        end
        local entry = {
            id=tostring(inv.id or "atual"),
            total_avaliadas=av.total_avaliadas,
            disponiveis=disp,
        }
        if av.indisponiveis ~= nil then
            entry.indisponiveis = av.indisponiveis
        end
        por_inv[#por_inv+1] = entry
    end
    local destaques = orqSortUniqueNums(destaques_raw)
    return {
        janela=janela,
        total_avisos=total_avisos,
        total_destaques=#destaques,
        pausar_para_decisao=(total_avisos > 0) and true or false,
        por_investigador=por_inv,
        destaques_cartas=destaques,
    }
end

local function orqGrafoNormalizado(chave, opcoes)
    if type(opcoes) == "table" and type(opcoes.grafo) == "table" then
        local g = {}
        for no, vizs in pairs(opcoes.grafo) do
            g[no] = orqSortStrings(vizs)
        end
        return g, nil
    end
    local sc = base.orquestrador_grafos[chave]
    if not sc then return nil, "Cenário desconhecido" end
    return sc.adjacencias, nil
end

function M.orquestrador_resumo()
    return copia(base.orquestrador_resumo)
end

function M.modo_jogo_config(modo)
    local cfg = base.orquestrador_modos[modo]
    if not cfg then return nil, "Modo de jogo desconhecido" end
    return copia(cfg)
end

function M.iniciar_partida(chave, opcoes)
    local c = base.cenarios[chave]
    if not c then return nil, "Cenário desconhecido" end
    local opts = type(opcoes) == "table" and opcoes or {}
    local modo = opts.modo ~= nil and opts.modo or "manual"
    local mcfg = base.orquestrador_modos[modo]
    if not mcfg then return nil, "Modo de jogo desconhecido" end
    local prep = assert(M.preparo(chave))
    local inst = assert(M.instaveis(chave))
    return {
        cenario=chave,
        nome_cenario=c.nome,
        modo=modo,
        rodada=1,
        fase="acoes",
        espaco_inicial=c.inicio,
        instaveis=inst,
        codice_ativo=copia(c.codice),
        automacao=copia(mcfg.automacao),
        preparo=prep,
    }
end

function M.avancar_fase(estado)
    if type(estado) ~= "table" then return nil, "Estado inválido" end
    local fase_atual = estado.fase
    local proxima = FASE_PROXIMA[fase_atual]
    if not proxima then return nil, "Fase desconhecida" end
    local modo = estado.modo ~= nil and estado.modo or "manual"
    local mcfg = base.orquestrador_modos[modo]
    if not mcfg then return nil, "Modo de jogo desconhecido" end
    local rodada_atual = (type(estado.rodada) == "number" and estado.rodada >= 1) and estado.rodada or 1
    local virou_rodada = (fase_atual == "mito") and true or false
    local nova_rodada = virou_rodada and (rodada_atual + 1) or rodada_atual
    local janela = FASE_JANELA[proxima]
    local por_inv = {}
    local destaques = {}
    if mcfg.automacao.gatilhos_habilidades then
        local gat, err = orqExecutarGatilhos({
            janela=janela,
            investigadores=estado.investigadores or {},
        })
        if not gat then return nil, err end
        por_inv = gat.por_investigador
        destaques = gat.destaques_cartas
    end
    local exec_fase = modo
    return {
        fase_anterior=fase_atual,
        fase=proxima,
        rodada=nova_rodada,
        virou_rodada=virou_rodada,
        reset_usos_rodada=virou_rodada,
        reset_terror_rodada=virou_rodada,
        modo=modo,
        execucao_fase=exec_fase,
        janela_entrada=janela,
        avisos_por_investigador=por_inv,
        destaques_cartas=destaques,
    }
end

function M.consultar_gatilhos(contexto)
    return orqExecutarGatilhos(contexto)
end

function M.resolver_gatilho(ability_id, contexto)
    local r, err = M.ativar_habilidade(ability_id, contexto)
    if not r then return nil, err end
    local out = {
        ok=(r.ok == true) and true or false,
        ability_id=r.id,
        efeitos=copia(r.efeitos or {}),
        custos=copia(r.custos_aplicados or {}),
        motivos=copia(r.motivos or {}),
    }
    if r.tts ~= nil then out.tts = r.tts end
    if r.registrar_uso ~= nil then out.registrar_uso = copia(r.registrar_uso) end
    return out
end

function M.rota_mais_curta(chave, origem, destinos, opcoes)
    local grafo, gerr = orqGrafoNormalizado(chave, opcoes)
    if not grafo then return nil, gerr end
    if type(origem) ~= "string" or grafo[origem] == nil then
        return nil, "Espaço de origem desconhecido"
    end
    local dest_list = {}
    if type(destinos) == "string" then
        dest_list[1] = destinos
    elseif type(destinos) == "table" then
        for i, d in ipairs(destinos) do dest_list[i] = d end
    end
    if #dest_list == 0 then
        return nil, "Informe pelo menos um destino"
    end
    local dest_set = {}
    for _, d in ipairs(dest_list) do dest_set[d] = true end

    local dist = {[origem]=0}
    local prev = {}
    local fila = {origem}
    local head = 1
    while head <= #fila do
        local u = fila[head]
        head = head + 1
        local vizs = grafo[u] or {}
        for _, v in ipairs(vizs) do
            if dist[v] == nil then
                dist[v] = dist[u] + 1
                prev[v] = u
                fila[#fila+1] = v
            end
        end
    end

    local melhor = nil
    local empatados = {}
    for d in pairs(dest_set) do
        local dd = dist[d]
        if dd ~= nil then
            if melhor == nil or dd < melhor then
                melhor = dd
                empatados = {d}
            elseif dd == melhor then
                empatados[#empatados+1] = d
            end
        end
    end
    if melhor == nil then
        return {
            alcancavel=false,
            origem=origem,
            destinos_empatados={},
            empate=false,
            caminho={},
        }
    end
    table.sort(empatados)
    local escolhido = empatados[1]
    local rev = {}
    local cur = escolhido
    while cur ~= nil do
        rev[#rev+1] = cur
        cur = prev[cur]
    end
    local caminho = {}
    for i = #rev, 1, -1 do caminho[#caminho+1] = rev[i] end
    local proximo = caminho[2] or origem
    local opts = type(opcoes) == "table" and opcoes or {}
    local espaco_final = escolhido
    if type(opts.passos) == "number" and opts.passos >= 0 and opts.passos % 1 == 0 then
        local idx = opts.passos + 1
        if idx > #caminho then idx = #caminho end
        espaco_final = caminho[idx]
    end
    return {
        alcancavel=true,
        origem=origem,
        destino_escolhido=escolhido,
        distancia=melhor,
        destinos_empatados=empatados,
        empate=(#empatados > 1) and true or false,
        caminho=caminho,
        proximo_espaco=proximo,
        espaco_final=espaco_final,
    }
end

function M.planejar_fase_monstros(estado)
    if type(estado) ~= "table" then return nil, "Estado inválido" end
    local chave = estado.cenario
    local sc = base.cenarios[chave]
    if not sc then return nil, "Cenário desconhecido" end
    local modo = estado.modo ~= nil and estado.modo or "manual"
    local mcfg = base.orquestrador_modos[modo]
    if not mcfg then return nil, "Modo de jogo desconhecido" end

    local invs = type(estado.investigadores) == "table" and estado.investigadores or {}
    if modo == "manual" then
        return {
            cenario=chave,
            modo="manual",
            execucao="manual",
            acoes_monstros={},
            preparacoes={},
            aviso="Modo manual (v1.1): ative e mova os monstros manualmente.",
            avisos_gatilhos={
                janela="ao_ativar_monstro",
                total_avisos=0,
                total_destaques=0,
                pausar_para_decisao=false,
                por_investigador={},
                destaques_cartas={},
            },
            destaques_cartas={},
        }
    end
    local gat, gerr = orqExecutarGatilhos({
        janela="ao_ativar_monstro",
        investigadores=invs,
    })
    if not gat then return nil, gerr end

    if modo == "semiautomatico" then
        return {
            cenario=chave,
            modo="semiautomatico",
            execucao="semiautomatico",
            acoes_monstros={},
            preparacoes={},
            aviso="Modo semiautomático: mova e ative os monstros manualmente; gatilhos e destaques estão ativos.",
            avisos_gatilhos=gat,
            destaques_cartas=copia(gat.destaques_cartas),
        }
    end

    local monstros = {}
    for i, m in ipairs(estado.monstros or {}) do monstros[i] = m end
    table.sort(monstros, function(a, b) return tostring(a.id) < tostring(b.id) end)

    local inv_by_id = {}
    for _, inv in ipairs(invs) do inv_by_id[tostring(inv.id)] = inv end

    local acoes = {}
    local preparacoes = {}
    local destaques_raw = {}
    for _, d in ipairs(gat.destaques_cartas) do destaques_raw[#destaques_raw+1] = d end

    for _, m in ipairs(monstros) do
        if m.preparado == false then
            preparacoes[#preparacoes+1] = {
                id=tostring(m.id),
                tts=m.tts,
                tipo="preparar_monstro",
            }
        else
            local inv_presa = {}
            for _, inv in ipairs(invs) do
                local dist_val = 999
                if type(m.espaco) == "string" and type(inv.espaco) == "string" then
                    local rr = M.rota_mais_curta(chave, m.espaco, inv.espaco, {grafo=estado.grafo})
                    if rr and rr.alcancavel then dist_val = rr.distancia end
                end
                local rec = type(inv.recursos) == "table" and inv.recursos or {}
                local habs = type(inv.habilidades) == "table" and inv.habilidades or {}
                inv_presa[#inv_presa+1] = {
                    id=tostring(inv.id),
                    dinheiro=rec.dinheiro or 0,
                    dano=inv.dano or 0,
                    ["Força"]=habs["Força"] or 0,
                    ["Determinação"]=habs["Determinação"] or 0,
                    ["Observação"]=habs["Observação"] or 0,
                    ["Influência"]=habs["Influência"] or 0,
                    ["Conhecimento"]=habs["Conhecimento"] or 0,
                    itens=rec.itens_possuidos or 0,
                    pistas=rec.pistas or 0,
                    aliados=rec.aliados_possuidos or 0,
                    feiticos=rec.feiticos_possuidos or 0,
                    espolios=rec.espolios or 0,
                    distancia=dist_val,
                }
            end
            local av, aerr = M.avaliar_monstro(m.tts, {
                acao="ativar",
                preparado=true,
                engajado=(m.engajado == true),
                investigadores=inv_presa,
            })
            if not av then return nil, aerr end
            local p1 = av.passos[1]
            if m.engajado == true and p1 and p1.tipo == "atacar" then
                local alvo_id = m.alvo_engajado ~= nil and tostring(m.alvo_engajado) or p1.alvo
                local gat_def_destaques = {}
                local alvo_inv = inv_by_id[alvo_id]
                if alvo_inv then
                    local gdef = orqExecutarGatilhos({
                        janela="ao_sofrer_dano",
                        investigadores={alvo_inv},
                        evento={janela="ao_sofrer_dano", dano=p1.dano, horror=p1.horror},
                    })
                    if gdef then
                        gat_def_destaques = gdef.destaques_cartas
                        for _, d in ipairs(gat_def_destaques) do destaques_raw[#destaques_raw+1] = d end
                    end
                end
                acoes[#acoes+1] = {
                    id=tostring(m.id),
                    tts=m.tts,
                    tipo="atacar",
                    alvo=alvo_id,
                    dano=p1.dano,
                    horror=p1.horror,
                    avisos=copia(av.avisos),
                    destaques_defesa=gat_def_destaques,
                }
            elseif p1 and p1.tipo == "mover_em_direcao" then
                local targets = {}
                if p1.destino == "presa" and type(p1.candidatos) == "table" and #p1.candidatos > 0 then
                    for _, cid in ipairs(p1.candidatos) do
                        local inv = inv_by_id[tostring(cid)]
                        if inv and type(inv.espaco) == "string" then
                            targets[#targets+1] = inv.espaco
                        end
                    end
                elseif type(m.destinos) == "table" and #m.destinos > 0 then
                    for _, sp in ipairs(m.destinos) do targets[#targets+1] = sp end
                elseif type(estado.instaveis) == "table" and #estado.instaveis > 0 then
                    for _, sp in ipairs(estado.instaveis) do targets[#targets+1] = sp end
                else
                    targets[1] = sc.inicio
                end
                local rota = M.rota_mais_curta(chave, m.espaco, targets, {passos=p1.movimento, grafo=estado.grafo})
                if rota and rota.alcancavel then
                    acoes[#acoes+1] = {
                        id=tostring(m.id),
                        tts=m.tts,
                        tipo="mover",
                        origem=m.espaco,
                        destino_alvo=rota.destino_escolhido,
                        espaco_final=rota.espaco_final,
                        caminho=rota.caminho,
                        empate=((p1.empate == true) or (rota.empate == true)) and true or false,
                        criterio=p1.criterio or "destino",
                    }
                    local p2 = av.passos[2]
                    if p2 and p2.tipo == "engajar" then
                        local no_espaco = {}
                        for _, inv in ipairs(invs) do
                            if inv.espaco == rota.espaco_final then
                                no_espaco[#no_espaco+1] = tostring(inv.id)
                            end
                        end
                        if #no_espaco > 0 then
                            table.sort(no_espaco)
                            acoes[#acoes+1] = {
                                id=tostring(m.id),
                                tts=m.tts,
                                tipo="engajar",
                                espaco=rota.espaco_final,
                                candidatos=no_espaco,
                            }
                        end
                    end
                else
                    acoes[#acoes+1] = {
                        id=tostring(m.id),
                        tts=m.tts,
                        tipo="sem_rota",
                        origem=m.espaco,
                        criterio=p1.criterio or "destino",
                    }
                end
            elseif p1 then
                acoes[#acoes+1] = {
                    id=tostring(m.id),
                    tts=m.tts,
                    tipo=p1.tipo,
                    avisos=copia(av.avisos),
                }
            end
        end
    end

    local destaques = orqSortUniqueNums(destaques_raw)
    return {
        cenario=chave,
        modo="automatico",
        execucao="automatico",
        acoes_monstros=acoes,
        preparacoes=preparacoes,
        avisos_gatilhos=gat,
        destaques_cartas=destaques,
    }
end

function M.planejar_encontro_jogador(estado_jogador, contexto_mapa)
    if type(estado_jogador) ~= "table" or type(estado_jogador.espaco) ~= "string" then
        return nil, "Informe estado_jogador com espaco"
    end
    local ctx = type(contexto_mapa) == "table" and contexto_mapa or {}
    local det, derr = M.detectar_baralho(estado_jogador.espaco, ctx)
    if not det then return nil, derr end

    local gat, gerr = orqExecutarGatilhos({
        janela="fase_encontros",
        investigadores={estado_jogador},
    })
    if not gat then return nil, gerr end

    if ctx.carta_tts == nil then
        return {
            estagio="detectar_baralho",
            deteccao=det,
            avisos_gatilhos=gat,
            destaques_cartas=copia(gat.destaques_cartas),
        }
    end

    if ctx.confirmacao == nil then
        local ab, aerr = M.abrir_encontro(ctx.carta_tts, {
            espaco=estado_jogador.espaco,
            quantidade=ctx.quantidade,
            escolha=ctx.escolha,
            opcao=ctx.opcao,
        })
        if not ab then return nil, aerr end
        return {
            estagio="abertura_segura",
            deteccao=det,
            encontro=ab,
            avisos_gatilhos=gat,
            destaques_cartas=copia(gat.destaques_cartas),
        }
    end

    local conf = ctx.confirmacao
    local res_ctx = {
        espaco=estado_jogador.espaco,
        quantidade=ctx.quantidade,
        escolha=conf.escolha ~= nil and conf.escolha or ctx.escolha,
        opcao=conf.opcao ~= nil and conf.opcao or ctx.opcao,
        pagou=conf.pagou,
        modo_resolucao=conf.modo_resolucao,
        passou=conf.passou,
        sucessos=conf.sucessos,
    }
    local res, rerr = M.resolver_encontro(ctx.carta_tts, res_ctx)
    if not res then return nil, rerr end

    local gat_out = gat
    if res.passou == false then
        local gfail, ferr = orqExecutarGatilhos({
            janela="ao_falhar_teste",
            investigadores={estado_jogador},
            evento={
                janela="ao_falhar_teste",
                dados_rolados=conf.dados_rolados or 5,
                sucessos=conf.sucessos or 0,
                falhou=true,
            },
        })
        if not gfail then return nil, ferr end
        gat_out = gfail
    end
    return {
        estagio="resolvido",
        deteccao=det,
        encontro=res,
        avisos_gatilhos=gat_out,
        destaques_cartas=copia(gat_out.destaques_cartas),
    }
end

function M.processar_ficha_mito(estado, ficha)
    if type(estado) ~= "table" then return nil, "Estado inválido" end
    local chave = estado.cenario
    if not base.cenarios[chave] then return nil, "Cenário desconhecido" end
    if type(ficha) ~= "table" or type(ficha.tipo) ~= "string" then
        return nil, "Informe a ficha do mito"
    end
    local modo = estado.modo ~= nil and estado.modo or "manual"
    local mcfg = base.orquestrador_modos[modo]
    if not mcfg then return nil, "Modo de jogo desconhecido" end
    local tipo = ficha.tipo
    local gat
    if mcfg.automacao.gatilhos_habilidades then
        local gerr
        gat, gerr = orqExecutarGatilhos({
            janela="ao_comprar_mito",
            investigadores=estado.investigadores or {},
            evento={janela="ao_comprar_mito", ficha_mito=tipo},
        })
        if not gat then return nil, gerr end
    else
        gat = {
            janela="ao_comprar_mito",
            total_avisos=0,
            total_destaques=0,
            pausar_para_decisao=false,
            por_investigador={},
            destaques_cartas={},
        }
    end

    local passos = {}
    local reacoes_codice = {}
    local function addReacoes(r)
        if not mcfg.automacao.codice_universal then return end
        if r and type(r.reacoes) == "table" then
            for _, rx in ipairs(r.reacoes) do
                reacoes_codice[#reacoes_codice+1] = rx
            end
        end
    end

    if tipo == "perdicao" then
        passos[#passos+1] = {tipo="espalhar_perdicao", origem="topo_eventos"}
        if type(ficha.evento_global) == "table" then
            local g = M.codice("global", {evento=ficha.evento_global})
            addReacoes(g)
        end
        if type(estado.mesa_codice) == "table" then
            local rc = M.codice(chave, estado.mesa_codice)
            addReacoes(rc)
        end
    elseif tipo == "pista" then
        passos[#passos+1] = {tipo="fazer_aparecer_pista", origem="topo_eventos"}
    elseif tipo == "monstro" then
        if ficha.monstro_tts ~= nil then
            local av, aerr = M.avaliar_monstro(ficha.monstro_tts, {
                acao="aparecer",
                investigadores=estado.investigadores or {},
            })
            if not av then return nil, aerr end
            passos[#passos+1] = {tipo="aparecer_monstro", tts=ficha.monstro_tts, destino=av.destino, passos=av.passos}
            if ficha.iniciais ~= nil then
                local hv = M.avaliar_monstro(ficha.monstro_tts, {acao="calcular_vida", iniciais=ficha.iniciais})
                if hv and hv.vida_total > 0 then
                    passos[#passos+1] = {tipo="definir_vida_monstro", tts=ficha.monstro_tts, vida_total=hv.vida_total}
                end
            end
        else
            passos[#passos+1] = {tipo="comprar_monstro", origem="baralho_monstros"}
        end
    elseif tipo == "explosao_portais" then
        passos[#passos+1] = {tipo="explosao_de_portais", origem="base_eventos"}
        if type(ficha.evento_global) == "table" then
            addReacoes(M.codice("global", {evento=ficha.evento_global}))
        end
    elseif tipo == "terror" then
        passos[#passos+1] = {tipo="espalhar_terror", origem="topo_eventos"}
        if type(ficha.evento_global) == "table" then
            addReacoes(M.codice("global", {evento=ficha.evento_global}))
        else
            addReacoes(M.codice("global", {evento={tipo="terror", perdicao_vizinhanca=ficha.perdicao_vizinhanca or 6, vizinhanca=ficha.vizinhanca or "", baralho_vazio=(ficha.baralho_vazio == true)}}))
        end
    elseif tipo == "manchete" then
        if ficha.manchete_tts ~= nil then
            local hm, merr = M.avaliar_manchete(ficha.manchete_tts, ficha.contexto_manchete or {evento="ao_revelar"})
            if not hm then return nil, merr end
            passos[#passos+1] = {tipo="resolver_manchete", tts=ficha.manchete_tts, categoria=hm.categoria, rumor=hm.rumor, passos=hm.passos, avisos=hm.avisos}
        else
            passos[#passos+1] = {tipo="comprar_manchete", origem="baralho_manchetes"}
        end
    elseif tipo == "acerto_contas" then
        local ac, aerr = M.acerto(chave, ficha.mesa_acerto or {})
        if not ac then return nil, aerr end
        passos[#passos+1] = {tipo="acerto_cenario", cenario=chave, passos=ac}
        for _, cond in ipairs(ficha.condicoes or {}) do
            local rc = M.avaliar_condicao(cond.tts, cond.contexto or {evento="acerto_de_contas"})
            if rc then
                passos[#passos+1] = {tipo="acerto_condicao", tts=cond.tts, resultado=rc}
            end
        end
        for _, rum in ipairs(ficha.rumores or {}) do
            local rr = M.avaliar_manchete(rum.tts, rum.contexto or {evento="acerto_de_contas"})
            if rr then
                passos[#passos+1] = {tipo="acerto_rumor", tts=rum.tts, resultado=rr}
            end
        end
    elseif tipo == "vazio" then
        passos[#passos+1] = {tipo="nenhum_efeito"}
    else
        return nil, "Tipo de ficha do mito desconhecido"
    end

    return {
        cenario=chave,
        modo=modo,
        ficha=tipo,
        passos=passos,
        reacoes_codice=reacoes_codice,
        avisos_gatilhos=gat,
        destaques_cartas=copia(gat.destaques_cartas),
    }
end

-- ==================== ORQUESTRADOR v10 (PARIDADE 100% LUA ↔ JS) ====================
local function orqIsRuaSpace(sp)
    if type(sp) ~= "string" then return false end
    return sp:sub(1, 4) == "Rua "
        or sp:sub(1, 6) == "Ponte "
        or sp:sub(1, 8) == "Avenida "
        or sp:sub(1, 8) == "Estrada "
        or sp:sub(1, 8) == "Caminho "
        or sp:sub(1, 7) == "Portal "
end

local function orqListContainsStr(lst, val)
    for _, v in ipairs(lst or {}) do
        if tostring(v) == tostring(val) then return true end
    end
    return false
end

local function orqCalcLimiteConcentracao(inv_tts, cartas)
    local st = inv_tts ~= nil and base.orq_investigadores_stats[tostring(inv_tts)] or nil
    if not st then return 2 end
    local regra = st.concentracao_regra or "fixo"
    if regra == "fixo" then return st.concentracao or 2 end
    if regra == "ilimitado" then return 99 end
    local alvo_tipo = nil
    if regra == "feiticos" then alvo_tipo = "feitiço"
    elseif regra == "aliados" then alvo_tipo = "aliado"
    elseif regra == "itens" then alvo_tipo = "item"
    end
    if not alvo_tipo then return st.concentracao or 2 end
    local n = 0
    for _, cid in ipairs(cartas or {}) do
        local c = base.cartas[tonumber(cid)]
        if c and c.tipo == alvo_tipo then
            n = n + 1
        end
    end
    return n
end

local function orqColetarMods(cartas)
    local mods = {
        mov_gratis = 2,
        ignora_monstro_mov = false,
        ignora_monstro_rua = false,
        nao_engaja = false,
        acoes_extra = 0,
        troca_vizinhanca = false,
        ataque_adjacente = false,
        melodia_cativante = false,
        defender_engajado = false,
        repetir_ataque = false,
        cartas_movimento = {},
    }
    local mov_seen = {}
    for _, cid in ipairs(cartas or {}) do
        local info = base.orq_cartas_ativaveis[tostring(cid)]
        if info and type(info.modificadores) == "table" then
            local m = info.modificadores
            if type(m.mov_gratis) == "number" and m.mov_gratis > mods.mov_gratis then
                mods.mov_gratis = m.mov_gratis
                if not mov_seen[tonumber(cid)] then
                    mov_seen[tonumber(cid)] = true
                    mods.cartas_movimento[#mods.cartas_movimento+1] = tonumber(cid)
                end
            end
            if m.ignora_monstro_mov == true then
                mods.ignora_monstro_mov = true
                if not mov_seen[tonumber(cid)] then
                    mov_seen[tonumber(cid)] = true
                    mods.cartas_movimento[#mods.cartas_movimento+1] = tonumber(cid)
                end
            end
            if m.ignora_monstro_rua == true then
                mods.ignora_monstro_rua = true
                if not mov_seen[tonumber(cid)] then
                    mov_seen[tonumber(cid)] = true
                    mods.cartas_movimento[#mods.cartas_movimento+1] = tonumber(cid)
                end
            end
            if m.nao_engaja == true then
                mods.nao_engaja = true
                if not mov_seen[tonumber(cid)] then
                    mov_seen[tonumber(cid)] = true
                    mods.cartas_movimento[#mods.cartas_movimento+1] = tonumber(cid)
                end
            end
            if type(m.acoes_extra) == "number" and m.acoes_extra > 0 then
                mods.acoes_extra = mods.acoes_extra + m.acoes_extra
            end
            if m.troca_vizinhanca == true then mods.troca_vizinhanca = true end
            if m.ataque_adjacente == true then mods.ataque_adjacente = true end
            if m.melodia_cativante == true then mods.melodia_cativante = true end
            if m.defender_engajado == true then mods.defender_engajado = true end
            if m.repetir_ataque == true then mods.repetir_ataque = true end
        end
    end
    table.sort(mods.cartas_movimento)
    return mods
end

function M.carta_vitalidade(tts)
    local n = tonumber(tts)
    if not n then return nil end
    local v = base.orq_cartas_vitais[tostring(math.floor(n))]
    if not v then return nil end
    return copia(v)
end

function M.investigador_stats(tts)
    local n = tonumber(tts)
    if not n then return nil end
    local v = base.orq_investigadores_stats[tostring(math.floor(n))]
    if not v then return nil end
    return copia(v)
end

function M.codice_por_tts(tts)
    local n = tonumber(tts)
    if not n then return nil end
    local v = base.orq_codice_por_tts[tostring(math.floor(n))]
    if not v then return nil end
    return copia(v)
end

function M.carta_ativaveis_info(tts)
    local n = tonumber(tts)
    if not n then return nil end
    local v = base.orq_cartas_ativaveis[tostring(math.floor(n))]
    if not v then return nil end
    return copia(v)
end

function M.calcular_movimentos(estado)
    if type(estado) ~= "table" then return nil, "Estado inválido" end
    local chave = estado.cenario
    local grafo, gerr = orqGrafoNormalizado(chave, {grafo=estado.grafo})
    if not grafo then return nil, gerr end
    local origem = estado.origem
    if type(origem) ~= "string" or grafo[origem] == nil then
        return nil, "Espaço de origem desconhecido"
    end
    local cartas = type(estado.cartas) == "table" and estado.cartas or {}
    local dinheiro = (type(estado.dinheiro) == "number" and estado.dinheiro >= 0) and math.floor(estado.dinheiro) or 0
    local mods = orqColetarMods(cartas)
    local tem_override = (type(estado.alcance_override) == "number" and estado.alcance_override >= 0)
    local alcance_gratis = tem_override and math.floor(estado.alcance_override) or mods.mov_gratis
    local alcance_max = tem_override and math.floor(estado.alcance_override) or (alcance_gratis + 2)
    local ignorar_monstros = (estado.ignorar_monstros == true)

    local gat_dest = {}
    for _, cid in ipairs(mods.cartas_movimento) do gat_dest[#gat_dest+1] = cid end
    local gat = orqExecutarGatilhos({
        janela="ao_mover",
        investigadores={{
            id=tostring(estado.id or "atual"),
            investigador=estado.investigador,
            cartas=cartas,
            usos=estado.usos or {},
        }},
    })
    if gat then
        for _, cid in ipairs(gat.destaques_cartas or {}) do gat_dest[#gat_dest+1] = cid end
    end
    local destaques = orqSortUniqueNums(gat_dest)

    if estado.engajado == true and not ignorar_monstros then
        return {
            legal=false,
            origem=origem,
            alcance_gratis=alcance_gratis,
            alcance_max=alcance_max,
            dinheiro=dinheiro,
            motivos_ilegais={"Engajado com um monstro: não é possível usar a ação Mover."},
            destinos_legais={},
            destinos_bloqueados={},
            cartas_movimento=destaques,
            destaques_cartas=destaques,
        }
    end

    local bloqueia_espaco = {}
    if not ignorar_monstros and not mods.ignora_monstro_mov and not mods.nao_engaja then
        for _, m in ipairs(estado.monstros_ativos or {}) do
            if type(m) == "table" and type(m.espaco) == "string" then
                local prep = (m.preparado ~= false)
                local elus = (m.elusivo == true)
                local obs = (m.observador == true)
                if prep and not elus and not obs then
                    if not (mods.ignora_monstro_rua and orqIsRuaSpace(m.espaco)) then
                        bloqueia_espaco[m.espaco] = true
                    end
                end
            end
        end
    end

    -- BFS completo (sem bloqueio) para detectar espaços alcançáveis bloqueados por monstros
    local all_dist = {[origem]=0}
    local all_fila = {origem}
    local ah = 1
    while ah <= #all_fila do
        local u = all_fila[ah]
        ah = ah + 1
        if all_dist[u] < alcance_max then
            for _, v in ipairs(grafo[u] or {}) do
                if all_dist[v] == nil then
                    all_dist[v] = all_dist[u] + 1
                    all_fila[#all_fila+1] = v
                end
            end
        end
    end

    -- BFS seguro: permite entrar/parar em espaço com monstro preparado, mas impede atravessá-lo
    local safe_dist = {[origem]=0}
    local safe_prev = {}
    local safe_fila = {origem}
    local sh = 1
    while sh <= #safe_fila do
        local u = safe_fila[sh]
        sh = sh + 1
        local d = safe_dist[u]
        if d < alcance_max and (u == origem or not bloqueia_espaco[u]) then
            for _, v in ipairs(grafo[u] or {}) do
                if safe_dist[v] == nil then
                    safe_dist[v] = d + 1
                    safe_prev[v] = u
                    safe_fila[#safe_fila+1] = v
                end
            end
        end
    end

    local legais = {}
    local bloqueados = {}
    for sp, ad in pairs(all_dist) do
        if sp ~= origem then
            local sd = safe_dist[sp]
            if sd ~= nil and sd <= alcance_max then
                local custo = tem_override and 0 or math.max(0, sd - alcance_gratis)
                if custo <= dinheiro then
                    local rev = {}
                    local cur = sp
                    while cur ~= nil do
                        rev[#rev+1] = cur
                        cur = safe_prev[cur]
                    end
                    local cam = {}
                    for i = #rev, 1, -1 do cam[#cam+1] = rev[i] end
                    legais[#legais+1] = {
                        espaco=sp,
                        distancia=sd,
                        custo=custo,
                        caminho=cam,
                    }
                else
                    bloqueados[#bloqueados+1] = {
                        espaco=sp,
                        distancia=sd,
                        custo=custo,
                        motivo="Falta dinheiro: custa $" .. tostring(custo) .. " e você tem $" .. tostring(dinheiro) .. ".",
                    }
                end
            else
                local custo_b = tem_override and 0 or math.max(0, ad - alcance_gratis)
                bloqueados[#bloqueados+1] = {
                    espaco=sp,
                    distancia=ad,
                    custo=custo_b,
                    motivo="Rota interrompida por um monstro preparado.",
                }
            end
        end
    end

    table.sort(legais, function(a, b)
        if a.distancia ~= b.distancia then return a.distancia < b.distancia end
        return a.espaco < b.espaco
    end)
    table.sort(bloqueados, function(a, b)
        if a.distancia ~= b.distancia then return a.distancia < b.distancia end
        return a.espaco < b.espaco
    end)

    return {
        legal=true,
        origem=origem,
        alcance_gratis=alcance_gratis,
        alcance_max=alcance_max,
        dinheiro=dinheiro,
        motivos_ilegais={},
        destinos_legais=legais,
        destinos_bloqueados=bloqueados,
        cartas_movimento=destaques,
        destaques_cartas=destaques,
    }
end

function M.acoes_investigador(estado)
    if type(estado) ~= "table" then return nil, "Estado inválido" end
    local fase = tostring(estado.fase or "acoes")
    local cartas = type(estado.cartas) == "table" and estado.cartas or {}
    local inv_tts = estado.investigador
    local usadas = type(estado.acoes_usadas) == "table" and estado.acoes_usadas or {}
    local mods = orqColetarMods(cartas)
    local limite_acoes = 2 + mods.acoes_extra
    local acoes_restantes = math.max(0, limite_acoes - #usadas)
    local limite_conc = orqCalcLimiteConcentracao(inv_tts, cartas)
    local engajado = (estado.engajado == true)
    local mon_esp = tonumber(estado.monstros_espaco) or 0
    local mon_adj = tonumber(estado.monstros_adjacentes) or 0
    local mon_evad = tonumber(estado.monstros_engajados_evadiveis) or 0
    local pistas = tonumber(estado.pistas) or 0
    local perd = tonumber(estado.perdicoes_espaco) or 0
    local conc = tonumber(estado.concentracoes) or 0
    local outros_esp = tonumber(estado.outros_investigadores_espaco) or 0
    local outros_viz = tonumber(estado.outros_investigadores_vizinhanca) or 0

    local function check_base(nome, permite_engajado, permite_repetir)
        local mot = {}
        if fase ~= "acoes" then
            mot[#mot+1] = "A fase atual não é a Fase de Ação."
        end
        if #usadas >= limite_acoes then
            mot[#mot+1] = "Você já usou todas as ações do turno (" .. tostring(limite_acoes) .. ")."
        end
        if nome ~= nil and orqListContainsStr(usadas, nome) and not permite_repetir then
            mot[#mot+1] = "Ação repetida nesta rodada."
        end
        if engajado and not permite_engajado then
            mot[#mot+1] = "Engajado com um monstro que restringe esta ação."
        end
        return mot
    end

    local padrao_nomes = {
        "Mover", "Coletar recursos", "Concentrar", "Defender",
        "Atacar", "Evadir", "Analisar", "Trocar",
    }
    local acoes_padrao = {}
    for _, nome in ipairs(padrao_nomes) do
        local perm_eng = (nome == "Atacar" or nome == "Evadir" or nome == "Concentrar" or (nome == "Defender" and mods.defender_engajado))
        local perm_rep = (nome == "Atacar" and mods.repetir_ataque)
        local mot = check_base(nome, perm_eng, perm_rep)
        local avisos_se = {}
        if nome == "Atacar" then
            if mon_esp <= 0 and not (mods.ataque_adjacente and mon_adj > 0) then
                mot[#mot+1] = "Não há monstro no seu espaço."
            end
        elseif nome == "Evadir" then
            if mon_evad <= 0 then
                mot[#mot+1] = "Não há monstros engajados dos quais seja possível evadir."
            end
        elseif nome == "Defender" then
            if perd <= 0 and not (mods.melodia_cativante and mon_esp > 0) then
                avisos_se[#avisos_se+1] = "Não há perdição no seu espaço para remover. A ação é legal (Regra 407), mas você não removerá perdições."
            end
        elseif nome == "Analisar" then
            if pistas <= 0 then
                avisos_se[#avisos_se+1] = "Você não tem pistas na sua ficha para analisar. A ação é legal (Regra 402), mas você não transferirá nenhuma pista ao cenário."
            end
        elseif nome == "Concentrar" then
            if conc >= 5 and limite_conc < 99 then
                avisos_se[#avisos_se+1] = "Você já está concentrado em todas as 5 proficiências (Regra 406.3)."
            elseif conc >= limite_conc then
                avisos_se[#avisos_se+1] = "Limite de concentração atual (" .. tostring(conc) .. "/" .. tostring(limite_conc) .. "): pela Regra 406.4, você ainda pode se concentrar em outra proficiência e descartar uma ficha depois."
            end
        elseif nome == "Trocar" then
            if outros_esp <= 0 and not (mods.troca_vizinhanca and outros_viz > 0) then
                mot[#mot+1] = "Não há outro investigador ao alcance."
            end
        end
        acoes_padrao[#acoes_padrao+1] = {
            nome=nome,
            legal=(#mot == 0) and true or false,
            ja_usada=orqListContainsStr(usadas, nome),
            motivos=mot,
            avisos_sem_efeito=avisos_se,
        }
    end

    local acoes_proprias = {}
    if inv_tts ~= nil then
        local inv_info = base.orq_cartas_ativaveis[tostring(math.floor(tonumber(inv_tts) or 0))]
        if inv_info and type(inv_info.acoes_manuais) == "table" then
            for _, ac in ipairs(inv_info.acoes_manuais) do
                if ac.tipo_ativacao == "acao" then
                    local mot = check_base(ac.rotulo, ac.pode_engajado == true, false)
                    acoes_proprias[#acoes_proprias+1] = {
                        id=ac.id,
                        tts=inv_info.tts,
                        rotulo=ac.rotulo,
                        aviso=ac.aviso,
                        legal=(#mot == 0) and true or false,
                        motivos=mot,
                    }
                end
            end
        end
    end

    local acoes_cartas = {}
    local seen_cid = {}
    local inv_num = tonumber(inv_tts)
    for _, cid in ipairs(cartas) do
        local n = tonumber(cid)
        if n and not seen_cid[n] and n ~= inv_num then
            seen_cid[n] = true
            local info = base.orq_cartas_ativaveis[tostring(math.floor(n))]
            if info and type(info.acoes_manuais) == "table" then
                for _, ac in ipairs(info.acoes_manuais) do
                    if ac.tipo_ativacao == "acao" then
                        local nome_check = (info.tts == 701000 or info.tts == 704400) and "Mover" or ac.rotulo
                        local mot = check_base(nome_check, ac.pode_engajado == true, false)
                        acoes_cartas[#acoes_cartas+1] = {
                            id=ac.id,
                            tts=info.tts,
                            nome_carta=info.nome,
                            rotulo=ac.rotulo,
                            aviso=ac.aviso,
                            legal=(#mot == 0) and true or false,
                            motivos=mot,
                        }
                    end
                end
            end
        end
    end
    table.sort(acoes_cartas, function(a, b)
        if a.tts ~= b.tts then return a.tts < b.tts end
        return tostring(a.id) < tostring(b.id)
    end)

    return {
        limite_acoes=limite_acoes,
        acoes_restantes=acoes_restantes,
        limite_concentracao=limite_conc,
        acoes_padrao=acoes_padrao,
        acoes_proprias=acoes_proprias,
        acoes_cartas=acoes_cartas,
    }
end

do
    local MAX_ESTADOS_BUSCA_ACERVO = 4096
    local PAPEIS_AJUSTE_TESTE = {
        ajuste_face=true,
        substituicao_rerrolagem=true,
        pontuacao=true,
        dado_extra_posterior=true,
        substituicao_proficiencia=true,
    }

    local function contemLista(lista, alvo)
        if type(lista) ~= "table" then return false end
        for _, v in ipairs(lista) do
            if v == alvo then return true end
        end
        return false
    end

    local function atorCompativel(exigido, atual)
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

    local function usoAtual(usos, escopo, id)
        if type(usos) ~= "table" then return 0 end
        local bucket = usos[escopo]
        if type(bucket) ~= "table" then return 0 end
        return bucket[id] or 0
    end

    local function normalizarCopias(estado)
        local by_id = {}
        local copias = {}
        local function add(item, eh_inv)
            local tid, id_copia
            local lado, dano, horror, associada, conc_carta = "Face", 0, 0, false, 0
            if type(item) == "number" then
                tid = math.floor(item)
                id_copia = "tts:" .. tostring(tid)
            elseif type(item) == "table" and item.tts ~= nil then
                local n = tonumber(item.tts)
                if not n then return end
                tid = math.floor(n)
                if type(item.id_copia) == "string" and item.id_copia ~= "" then
                    id_copia = item.id_copia
                elseif type(item.instanceId) == "string" and item.instanceId ~= "" then
                    id_copia = item.instanceId
                else
                    id_copia = "tts:" .. tostring(tid)
                end
                lado = item.lado or "Face"
                dano = item.dano or 0
                horror = item.horror or 0
                associada = (item.associada == true) and true or false
                conc_carta = item.concentracoes_carta or 0
            else
                return
            end
            if not by_id[id_copia] then
                local obj = {
                    id_copia=id_copia,
                    tts=tid,
                    lado=lado,
                    dano=dano,
                    horror=horror,
                    associada=associada,
                    concentracoes_carta=conc_carta,
                    eh_investigador=eh_inv and true or false,
                }
                by_id[id_copia] = obj
                copias[#copias+1] = obj
            end
        end
        if type(estado.cartas) == "table" then
            for _, item in ipairs(estado.cartas) do add(item, false) end
        end
        if estado.investigador ~= nil then
            local inv_n = tonumber(estado.investigador)
            if inv_n then add(math.floor(inv_n), true) end
        end
        table.sort(copias, function(a, b)
            if a.tts ~= b.tts then return a.tts < b.tts end
            return tostring(a.id_copia) < tostring(b.id_copia)
        end)
        return copias
    end

    local function cartaMaos(tts)
        local hc = base.habilidades_cartas[tostring(tts)]
        if hc and hc.atributos and type(hc.atributos.maos) == "number" then
            return hc.atributos.maos
        end
        return 0
    end

    local function ehArma(tts)
        local hc = base.habilidades_cartas[tostring(tts)]
        return (hc and hc.atributos and contemLista(hc.atributos.tracos, "Arma")) and true or false
    end

    local function limiteConcentracao(estado, copias, estado_norm)
        if type(estado_norm.limite_concentracao) == "number" then
            return estado_norm.limite_concentracao
        end
        local lim = 2
        if estado.investigador ~= nil then
            local inv_n = tonumber(estado.investigador)
            if inv_n then
                local inv = base.habilidades_cartas[tostring(math.floor(inv_n))]
                local lc = inv and inv.atributos and inv.atributos.limite_concentracao or nil
                if type(lc) == "number" then
                    lim = lc
                elseif lc == "ilimitado" then
                    lim = 999
                elseif lc == "feiticos" or lc == "aliados" or lc == "itens" then
                    local pref = lc == "feiticos" and "Feitiço" or (lc == "aliados" and "Aliad" or "Item")
                    local cnt = 0
                    for _, c in ipairs(copias) do
                        local hc = base.habilidades_cartas[tostring(c.tts)]
                        local ti = hc and hc.atributos and hc.atributos.tipo_impresso or nil
                        if type(ti) == "string" and ti:sub(1, #pref) == pref then cnt = cnt + 1 end
                    end
                    lim = cnt
                end
            end
        end
        local tts_set = {}
        for _, c in ipairs(copias) do tts_set[c.tts] = true end
        if tts_set[703200] then lim = lim + 1 end
        if tts_set[565610] then lim = lim + 1 end
        if tts_set[565618] then lim = lim + 1 end
        if tts_set[43200] then lim = lim + 1 end
        return lim
    end

    local function calcularTesteProjecao(estado, req, proj_ver)
        local acao = tostring(req.acao or "Teste")
        local acao_low = acao:lower()
        local acao_norm = (acao_low == "feitiço" or acao_low == "feitico" or acao_low == "lancar_feitico") and "feitico" or acao_low
        local mon = nil
        if req.monstro_tts ~= nil then
            local mn = tonumber(req.monstro_tts)
            if mn then mon = base.mundo_monstros[tostring(math.floor(mn))] end
        end

        local prof = req.proficiencia
        if type(prof) ~= "string" or prof == "" then
            if acao_low == "atacar" then
                prof = (mon and mon.ataque_proficiencia) or "Força"
            elseif acao_low == "evadir" then
                prof = (mon and mon.evasao_proficiencia) or "Observação"
            elseif acao_low == "defender" then
                prof = "Conhecimento"
            elseif acao_low == "analisar" then
                prof = "Observação"
            else
                prof = "Observação"
            end
        end

        local inv_st = nil
        if estado.investigador ~= nil then
            local inv_n = tonumber(estado.investigador)
            if inv_n then inv_st = base.orq_investigadores_stats[tostring(math.floor(inv_n))] end
        end

        local teste_impossivel = false
        local motivo_impossivel = nil
        if estado.sem_proficiencia == true or req.sem_proficiencia == true then
            teste_impossivel = true
            motivo_impossivel = "proficiencia_ausente"
        elseif inv_st and type(inv_st[prof]) ~= "number" and not (type(estado.stats) == "table" and type(estado.stats[prof]) == "number") then
            teste_impossivel = true
            motivo_impossivel = "proficiencia_ausente"
        end

        local valor_base
        if teste_impossivel then
            valor_base = 0
        elseif type(estado.stats) == "table" and type(estado.stats[prof]) == "number" then
            valor_base = math.floor(estado.stats[prof])
        elseif inv_st and type(inv_st[prof]) == "number" then
            valor_base = inv_st[prof]
        else
            valor_base = 2
        end

        local mod_monstro = 0
        if type(req.mod_monstro) == "number" then
            mod_monstro = math.floor(req.mod_monstro)
        elseif mon then
            if acao_low == "atacar" and type(mon.ataque_mod) == "number" then
                mod_monstro = mon.ataque_mod
            elseif acao_low == "evadir" and type(mon.evasao_mod) == "number" then
                mod_monstro = mon.evasao_mod
            end
        end
        local bonus_exausto = 0

        local copias = normalizarCopias(estado)
        local tem_peter, tem_nathaniel = false, false
        for _, c in ipairs(copias) do
            if c.tts == 43100 then tem_peter = true end
            if c.tts == 993000 then tem_nathaniel = true end
        end
        local r_raw = type(estado.recursos) == "table" and estado.recursos or {}
        local maos_max = r_raw.maos_max ~= nil and math.floor(tonumber(r_raw.maos_max)) or (2 + (tem_peter and 1 or 0))
        local maos_usadas_pre = 0
        if r_raw.maos_usadas ~= nil then
            maos_usadas_pre = math.floor(tonumber(r_raw.maos_usadas))
        elseif r_raw.maos_livres ~= nil then
            maos_usadas_pre = math.max(0, maos_max - math.floor(tonumber(r_raw.maos_livres)))
        end
        if type(req.maos_reservadas) == "number" then
            maos_usadas_pre = maos_usadas_pre + math.floor(req.maos_reservadas)
        end
        local maos_disponiveis = math.max(0, maos_max - maos_usadas_pre)

        local copias_reservadas = {}
        local tem_copias_reservadas = false
        local function addReservadas(lista)
            if type(lista) ~= "table" then return end
            for _, item in ipairs(lista) do
                if type(item) == "number" then
                    copias_reservadas["tts:" .. tostring(math.floor(item))] = true
                    tem_copias_reservadas = true
                elseif type(item) == "string" and item ~= "" then
                    copias_reservadas[item] = true
                    tem_copias_reservadas = true
                elseif type(item) == "table" then
                    if type(item.id_copia) == "string" and item.id_copia ~= "" then
                        copias_reservadas[item.id_copia] = true
                        tem_copias_reservadas = true
                    elseif type(item.instanceId) == "string" and item.instanceId ~= "" then
                        copias_reservadas[item.instanceId] = true
                        tem_copias_reservadas = true
                    elseif item.tts ~= nil and tonumber(item.tts) then
                        copias_reservadas["tts:" .. tostring(math.floor(tonumber(item.tts)))] = true
                        tem_copias_reservadas = true
                    end
                end
            end
        end
        addReservadas(estado.copias_reservadas)
        addReservadas(req.copias_reservadas)

        if teste_impossivel then
            return {
                projecao_acervo_versao=proj_ver,
                acao=acao,
                proficiencia=prof,
                teste_impossivel=true,
                motivo_impossivel=motivo_impossivel,
                valor_base=0,
                mod_monstro=mod_monstro,
                bonus_exausto=0,
                bonus_passivo=0,
                bonus_ativavel_max=0,
                bonus_concentracao=0,
                bruto_base=0,
                bruto_max=0,
                diferenca_apos_piso=0,
                dados_base=0,
                dados_max=0,
                maos_max=maos_max,
                maos_usadas_pre=maos_usadas_pre,
                maos_disponiveis=maos_disponiveis,
                maos_selecao_max=maos_usadas_pre,
                selecao_max={},
                empates_max=0,
                alternativas_max={},
                busca_incompleta=false,
                oportunidades_ajuste={},
                requisitos_pendentes={},
                avisos_cartas={},
                destaques_cartas={},
            }
        end

        local conc_array = {}
        if type(r_raw.concentracoes) == "table" then
            for i, v in ipairs(r_raw.concentracoes) do conc_array[i] = v end
        elseif type(estado.concentracoes_por_prof) == "table" then
            local pkeys = {}
            for k in pairs(estado.concentracoes_por_prof) do pkeys[#pkeys+1] = k end
            table.sort(pkeys, function(a, b) return tostring(a) < tostring(b) end)
            for _, k in ipairs(pkeys) do
                local v = estado.concentracoes_por_prof[k]
                local n = v == true and 1 or (type(v) == "number" and v > 0 and math.floor(v) or 0)
                for _ = 1, n do conc_array[#conc_array+1] = k end
            end
        elseif type(estado.concentracoes) == "number" and estado.concentracoes > 0 then
            for _ = 1, math.floor(estado.concentracoes) do conc_array[#conc_array+1] = "__generica__" end
        end

        local recursos_norm = copia(r_raw)
        recursos_norm.maos_max = maos_max
        recursos_norm.maos_usadas = maos_usadas_pre
        recursos_norm.concentracoes = conc_array

        local estado_norm = type(estado.estado) == "table" and copia(estado.estado) or {}
        for _, k in ipairs({"engajado", "atrasado", "condicoes", "espaco_perdicao", "vizinhanca", "cidade", "em_rua", "limite_concentracao", "no_limite_concentracao"}) do
            if estado_norm[k] == nil and estado[k] ~= nil then
                estado_norm[k] = copia(estado[k])
            end
        end
        local lim_conc = limiteConcentracao(estado, copias, estado_norm)

        local req_ev = type(req.evento) == "table" and copia(req.evento) or {}
        local evento_base = req_ev
        evento_base.proficiencia = prof
        evento_base.tipo_acao = acao_norm
        evento_base.ator = evento_base.ator or "proprio"
        local eh_encontro = (req.encontro == true or acao_low == "encontro" or req_ev.encontro == true)

        if req.monstro_espolio ~= nil then
            evento_base.monstro_espolio = (req.monstro_espolio == true) and true or false
        elseif evento_base.monstro_espolio == nil and mon then
            evento_base.monstro_espolio = (mon.espolio == true) and true or false
        end

        if req.monstro_humano ~= nil then
            evento_base.monstro_humano = (req.monstro_humano == true) and true or false
        elseif evento_base.monstro_humano == nil and mon then
            evento_base.monstro_humano = (tostring(mon.subtipo or ""):lower():find("human", 1, true) ~= nil) and true or false
        end

        if req.monstro_epico ~= nil then
            evento_base.monstro_epico = (req.monstro_epico == true) and true or false
        elseif evento_base.monstro_epico == nil and mon then
            evento_base.monstro_epico = contemLista(mon.palavras_chave, "epico") and true or false
        end

        if req.monstro_elite ~= nil then
            evento_base.monstro_elite = (req.monstro_elite == true) and true or false
        elseif evento_base.monstro_elite == nil and mon then
            evento_base.monstro_elite = contemLista(mon.palavras_chave, "elite") and true or false
        end

        if req.monstro_subtipo ~= nil then
            evento_base.monstro_subtipo = req.monstro_subtipo
        elseif evento_base.monstro_subtipo == nil and mon and mon.subtipo then
            evento_base.monstro_subtipo = mon.subtipo
        end

        if req.dano_ou_espolio_no_feitico == true then
            evento_base.dano_ou_espolio_no_feitico = true
        end

        local function acaoCombina(tag)
            if tag == "qualquer" or tag == nil then return true end
            if acao_norm == "feitico" then return tag == "feitico" end
            return tag == acao_norm
        end

        local function profCombina(profs)
            return type(profs) == "table" and (contemLista(profs, "qualquer") or contemLista(profs, prof))
        end

        local req_pendentes_set = {}
        local usos = type(estado.usos) == "table" and estado.usos or {}

        local function clausulaBloqueadaNathaniel(cl, cp)
            if not tem_nathaniel or cp.tts == 993200 then return false end
            if not ehArma(cp.tts) then return false end
            local pr = type(cl.prerequisitos) == "table" and cl.prerequisitos or {}
            return pr.tipo_acao == "atacar" or cl.acao == "atacar" or contemLista(cl.janelas, "ao_atacar") or contemLista(cl.janelas, "antes_atacar")
        end

        local function clausulaElegivelSemMaos(cl, cp)
            if clausulaBloqueadaNathaniel(cl, cp) then return false end
            if cl.apenas_encontro == true and not eh_encontro then return false end
            local lim = type(cl.limite) == "table" and cl.limite or {}
            if lim.tipo and lim.tipo ~= "ilimitado" and lim.tipo ~= "capacidade_carta" and lim.tipo ~= "por_evento" and (lim.maximo or 0) > 0 then
                if usoAtual(usos, lim.escopo, cl.id) >= lim.maximo then return false end
            end
            local pr = type(cl.prerequisitos) == "table" and cl.prerequisitos or {}
            local pkeys = {}
            for pk in pairs(pr) do pkeys[#pkeys+1] = pk end
            table.sort(pkeys, function(a, b) return tostring(a) < tostring(b) end)
            for _, pk in ipairs(pkeys) do
                if pk ~= "mao_livre" then
                    local pv = pr[pk]
                    local ok = true
                    if pk == "lado_ativo" then ok = (cp.lado == pv)
                    elseif pk == "associada" then ok = (cp.associada == pv)
                    elseif pk == "ator_evento" then ok = atorCompativel(pv, evento_base.ator)
                    elseif pk == "proficiencia" then
                        if type(pv) == "table" then ok = contemLista(pv, prof)
                        else ok = (prof == pv) end
                    elseif pk == "proficiencia_diferente" then ok = (prof ~= pv)
                    elseif pk == "proficiencia_concentrada" then ok = contemLista(conc_array, prof)
                    elseif pk == "tipo_acao" then
                        if type(pv) == "table" then ok = contemLista(pv, evento_base.tipo_acao)
                        else ok = (evento_base.tipo_acao == pv) end
                    elseif pk == "no_limite_concentracao" then
                        local no_lim = (estado_norm.no_limite_concentracao == true) or (#conc_array >= lim_conc)
                        ok = (no_lim == pv)
                    elseif pk == "monstro_espolio" then
                        if evento_base.monstro_espolio == nil then
                            req_pendentes_set["monstro_espolio"] = true
                            ok = (false == pv)
                        else
                            ok = ((evento_base.monstro_espolio == true) == pv)
                        end
                    elseif pk == "monstro_humano" then
                        if evento_base.monstro_humano == nil then
                            req_pendentes_set["monstro_humano"] = true
                            ok = (false == pv)
                        else
                            ok = ((evento_base.monstro_humano == true) == pv)
                        end
                    elseif pk == "dano_ou_espolio_no_feitico" then
                        ok = ((evento_base.dano_ou_espolio_no_feitico == true) == pv)
                    elseif pk == "engajado" then ok = ((estado_norm.engajado == true) == pv)
                    elseif pk == "atrasado" then ok = ((estado_norm.atrasado == true) == pv)
                    elseif pk == "espaco_perdicao_min" then ok = ((estado_norm.espaco_perdicao or 0) >= pv)
                    elseif pk == "vizinhanca_pistas_min" then ok = ((estado_norm.vizinhanca_pistas or 0) >= pv)
                    elseif pk == "pistas_ou_vizinhanca_min" then ok = (((recursos_norm.pistas or 0) + (estado_norm.vizinhanca_pistas or 0)) >= pv)
                    elseif pk == "espaco_monstros_min" then ok = ((estado_norm.espaco_monstros or 0) >= pv)
                    end
                    if not ok then return false end
                end
            end
            for _, cu in ipairs(cl.custos or {}) do
                local ct = cu.tipo
                local qtd = cu.quantidade or 0
                if ct ~= "maos" then
                    if ct == "dinheiro" and (recursos_norm.dinheiro or 0) < qtd then return false end
                    if ct == "espolio" and (recursos_norm.espolios or 0) < qtd then return false end
                    if ct == "pista" and (recursos_norm.pistas or 0) < qtd then return false end
                    if ct == "concentracao" then
                        local ok_c = cu.proficiencia ~= nil and contemLista(conc_array, cu.proficiencia) or (#conc_array >= qtd)
                        if not ok_c then return false end
                    end
                    if (ct == "horror" or ct == "horror_direto") and (recursos_norm.sanidade ~= nil and recursos_norm.sanidade or 6) < qtd then return false end
                    if (ct == "dano" or ct == "dano_direto") and (recursos_norm.vida ~= nil and recursos_norm.vida or 6) < qtd then return false end
                end
            end
            return true
        end

        local bonus_passivo = 0
        local destaques_raw = {}
        local free_optional_items = {}
        local constrained_groups = {}

        for _, cp in ipairs(copias) do
            local info = base.orq_cartas_ativaveis[tostring(cp.tts)]
            if info then
                local opt_list = {}
                for _, cl in ipairs(info.clausulas_teste or {}) do
                    if cl.papel == "preparacao" and acaoCombina(cl.acao) and profCombina(cl.proficiencias) and clausulaElegivelSemMaos(cl, cp) then
                        local maos_ef = copias_reservadas[cp.id_copia] and 0 or (cl.maos or 0)
                        local pr = type(cl.prerequisitos) == "table" and cl.prerequisitos or {}
                        if (cl.passivo == true or cl.opcional == false) and maos_ef == 0 and pr.mao_livre == nil then
                            bonus_passivo = bonus_passivo + (cl.quantidade or 0)
                            destaques_raw[#destaques_raw+1] = cp.tts
                        else
                            opt_list[#opt_list+1] = {cl=cl, copia=cp, maos_ef=maos_ef}
                        end
                    end
                end
                if #opt_list > 0 then
                    local tem_restricao = false
                    local cabe_alguma = false
                    for _, x in ipairs(opt_list) do
                        local pr = type(x.cl.prerequisitos) == "table" and x.cl.prerequisitos or {}
                        if x.maos_ef > 0 or pr.mao_livre ~= nil or x.cl.grupo_alternativa ~= nil then
                            tem_restricao = true
                        end
                        if maos_usadas_pre + x.maos_ef <= maos_max then
                            cabe_alguma = true
                        end
                    end
                    if not tem_restricao and #opt_list == 1 then
                        free_optional_items[#free_optional_items+1] = opt_list[1]
                        destaques_raw[#destaques_raw+1] = cp.tts
                    else
                        if cabe_alguma then destaques_raw[#destaques_raw+1] = cp.tts end
                        constrained_groups[#constrained_groups+1] = {copia=cp, opcoes=opt_list}
                    end
                end
            end
        end

        local bonus_conc = 0
        local bonus_conc_base = 0
        local bonus_conc_opt = 0
        if type(estado.concentracoes_por_prof) == "table" then
            local raw_cp = estado.concentracoes_por_prof[prof]
            if raw_cp == true then bonus_conc = 1
            elseif type(raw_cp) == "number" and raw_cp > 0 then bonus_conc = math.floor(raw_cp) end
            bonus_conc_base = bonus_conc
        elseif type(estado.concentracoes) == "number" and estado.concentracoes > 0 then
            bonus_conc = 1
            bonus_conc_opt = 1
        end

        local bruto_base = valor_base + mod_monstro + bonus_exausto + bonus_passivo + bonus_conc_base
        local dados_base = math.max(1, bruto_base)

        local free_sum = 0
        local free_entries = {}
        for _, x in ipairs(free_optional_items) do
            free_sum = free_sum + (x.cl.quantidade or 0)
            free_entries[#free_entries+1] = {
                id_copia=x.copia.id_copia,
                tts=x.copia.tts,
                clausula_id=x.cl.id,
                efeito_indice=x.cl.efeito_indice,
                quantidade=x.cl.quantidade or 0,
                maos=x.cl.maos or 0,
            }
        end

        local estados_visitados = 0
        local busca_incompleta = false
        local best_dados, best_bruto, best_maos, best_sig = nil, nil, nil, nil
        local best_selecao = {}
        local best_bonus_opt = 0
        local tied_map = {}

        local function avaliarFolha(escolhidos, maos_extra)
            local total_maos = maos_usadas_pre + maos_extra
            if total_maos > maos_max then return end
            local maos_livres_finais = maos_max - total_maos
            local bonus_constrained = 0
            for _, item in ipairs(escolhidos) do
                local pr = type(item.cl.prerequisitos) == "table" and item.cl.prerequisitos or {}
                if pr.mao_livre ~= nil then
                    if ((maos_livres_finais >= 1) and true or false) ~= pr.mao_livre then return end
                end
                bonus_constrained = bonus_constrained + (item.cl.quantidade or 0)
            end
            local bonus_opt = free_sum + bonus_constrained
            local bruto = bruto_base + bonus_conc_opt + bonus_opt
            local dados = math.max(1, bruto)

            local sel = {}
            for _, fe in ipairs(free_entries) do sel[#sel+1] = fe end
            for _, x in ipairs(escolhidos) do
                sel[#sel+1] = {
                    id_copia=x.copia.id_copia,
                    tts=x.copia.tts,
                    clausula_id=x.cl.id,
                    efeito_indice=x.cl.efeito_indice,
                    quantidade=x.cl.quantidade or 0,
                    maos=x.cl.maos or 0,
                }
            end
            table.sort(sel, function(a, b)
                if a.tts ~= b.tts then return a.tts < b.tts end
                if a.id_copia ~= b.id_copia then return tostring(a.id_copia) < tostring(b.id_copia) end
                return tostring(a.clausula_id) < tostring(b.clausula_id)
            end)
            local ids = {}
            for i, x in ipairs(sel) do ids[i] = x.clausula_id end
            local sig = table.concat(ids, "|")

            if best_dados == nil or dados > best_dados or (dados == best_dados and bruto > best_bruto) then
                best_dados = dados
                best_bruto = bruto
                best_maos = total_maos
                best_sig = sig
                best_selecao = sel
                best_bonus_opt = bonus_opt
                tied_map = {[sig]=ids}
            elseif dados == best_dados and bruto == best_bruto then
                if tied_map[sig] == nil then tied_map[sig] = ids end
                if total_maos < best_maos or (total_maos == best_maos and sig < best_sig) then
                    best_maos = total_maos
                    best_sig = sig
                    best_selecao = sel
                    best_bonus_opt = bonus_opt
                end
            end
        end

        local escolhidos_atual = {}
        local function explorar(idx, maos_extra)
            if busca_incompleta then return end
            estados_visitados = estados_visitados + 1
            if estados_visitados > MAX_ESTADOS_BUSCA_ACERVO then
                busca_incompleta = true
                return
            end
            if idx > #constrained_groups then
                avaliarFolha(escolhidos_atual, maos_extra)
                return
            end
            local grp = constrained_groups[idx]
            explorar(idx + 1, maos_extra)
            for _, op in ipairs(grp.opcoes) do
                if maos_usadas_pre + maos_extra + op.maos_ef <= maos_max then
                    escolhidos_atual[#escolhidos_atual+1] = op
                    explorar(idx + 1, maos_extra + op.maos_ef)
                    escolhidos_atual[#escolhidos_atual] = nil
                end
            end
        end
        explorar(1, 0)

        if best_dados == nil then
            best_dados = math.max(1, bruto_base + bonus_conc_opt)
            best_bruto = bruto_base + bonus_conc_opt
            best_maos = maos_usadas_pre
            best_selecao = {}
            best_bonus_opt = 0
            tied_map = {[""]={}}
        end

        local tied_keys = {}
        for k in pairs(tied_map) do tied_keys[#tied_keys+1] = k end
        table.sort(tied_keys)
        local alternativas_max = {}
        for i, k in ipairs(tied_keys) do alternativas_max[i] = tied_map[k] end

        local selecao_max_copias = {}
        for _, x in ipairs(best_selecao) do selecao_max_copias[x.id_copia] = true end

        local oportunidades_ajuste = {}
        for _, cp in ipairs(copias) do
            local info = base.orq_cartas_ativaveis[tostring(cp.tts)]
            if info then
                for _, cl in ipairs(info.clausulas_teste or {}) do
                    if PAPEIS_AJUSTE_TESTE[cl.papel] and acaoCombina(cl.acao) and not clausulaBloqueadaNathaniel(cl, cp) then
                        local pr = type(cl.prerequisitos) == "table" and cl.prerequisitos or {}
                        if pr.lado_ativo == nil or cp.lado == pr.lado_ativo then
                            local maos_ef = copias_reservadas[cp.id_copia] and 0 or (cl.maos or 0)
                            local comp_pre = (maos_usadas_pre + maos_ef <= maos_max) and true or false
                            local ja_sel = selecao_max_copias[cp.id_copia] == true
                            local comp_max = ja_sel and (best_maos <= maos_max) or (best_maos + maos_ef <= maos_max)
                            oportunidades_ajuste[#oportunidades_ajuste+1] = {
                                id=cl.id,
                                id_copia=cp.id_copia,
                                tts=cp.tts,
                                papel=cl.papel,
                                maos=cl.maos or 0,
                                compativel_maos_pre=comp_pre,
                                compativel_com_selecao_max=comp_max and true or false,
                            }
                            if comp_pre then destaques_raw[#destaques_raw+1] = cp.tts end
                        end
                    end
                end
            end
        end
        table.sort(oportunidades_ajuste, function(a, b)
            if a.tts ~= b.tts then return a.tts < b.tts end
            if a.id_copia ~= b.id_copia then return tostring(a.id_copia) < tostring(b.id_copia) end
            return tostring(a.id) < tostring(b.id)
        end)

        local req_sel_raw = type(req.selected) == "table" and req.selected or (type(req.selecao) == "table" and req.selecao or nil)
        local validacao_selecao = nil
        if req_sel_raw ~= nil then
            local solicitada = {}
            local sel_copias = {}
            local seen_sel_copia = {}
            local motivos_sel = {}
            local function addMotivo(m)
                if not contemLista(motivos_sel, m) then motivos_sel[#motivos_sel+1] = m end
            end

            for _, item in ipairs(req_sel_raw) do
                local alvo_copia = nil
                local rotulo = item
                if type(item) == "number" then
                    local tid = math.floor(item)
                    rotulo = tid
                    for _, c in ipairs(copias) do
                        if c.tts == tid and not seen_sel_copia[c.id_copia] then alvo_copia = c; break end
                    end
                    if not alvo_copia then
                        for _, c in ipairs(copias) do
                            if c.tts == tid then alvo_copia = c; break end
                        end
                    end
                elseif type(item) == "string" then
                    for _, c in ipairs(copias) do
                        if c.id_copia == item then alvo_copia = c; break end
                    end
                    if not alvo_copia then
                        local pref = item:match("^([^:]+):")
                        local mt = tonumber(pref)
                        if mt then
                            mt = math.floor(mt)
                            for _, c in ipairs(copias) do
                                if c.tts == mt then alvo_copia = c; break end
                            end
                        end
                    end
                elseif type(item) == "table" then
                    if type(item.id_copia) == "string" then
                        rotulo = item.id_copia
                        for _, c in ipairs(copias) do
                            if c.id_copia == item.id_copia then alvo_copia = c; break end
                        end
                    elseif item.tts ~= nil then
                        local tid = math.floor(tonumber(item.tts))
                        rotulo = tid
                        for _, c in ipairs(copias) do
                            if c.tts == tid then alvo_copia = c; break end
                        end
                    end
                end
                solicitada[#solicitada+1] = rotulo
                if not alvo_copia then
                    addMotivo("invalid_target")
                elseif not seen_sel_copia[alvo_copia.id_copia] then
                    seen_sel_copia[alvo_copia.id_copia] = true
                    sel_copias[#sel_copias+1] = alvo_copia
                end
            end

            local maos_sel_nec = maos_usadas_pre
            local prep_por_copia_sel = {}
            for _, cp in ipairs(sel_copias) do
                local info = base.orq_cartas_ativaveis[tostring(cp.tts)]
                local clausulas = info and info.clausulas_teste or {}
                local bloqueada_nat = false
                local tem_compat = false
                local maos_carta = 0
                local prep_clausulas = {}
                for _, cl in ipairs(clausulas) do
                    if acaoCombina(cl.acao) then
                        if clausulaBloqueadaNathaniel(cl, cp) then
                            bloqueada_nat = true
                        elseif cl.papel == "preparacao" then
                            if profCombina(cl.proficiencias) and clausulaElegivelSemMaos(cl, cp) then
                                tem_compat = true
                                prep_clausulas[#prep_clausulas+1] = cl
                                if (cl.maos or 0) > maos_carta then maos_carta = cl.maos or 0 end
                            end
                        elseif PAPEIS_AJUSTE_TESTE[cl.papel] or cl.papel == "rerrolagem" then
                            local pr = type(cl.prerequisitos) == "table" and cl.prerequisitos or {}
                            if pr.lado_ativo == nil or cp.lado == pr.lado_ativo then
                                tem_compat = true
                                if (cl.maos or 0) > maos_carta then maos_carta = cl.maos or 0 end
                            end
                        end
                    end
                end
                if not tem_compat then
                    addMotivo(bloqueada_nat and "arma_bloqueada_nathaniel" or "incompatible_selection")
                    maos_carta = cartaMaos(cp.tts)
                end
                if not copias_reservadas[cp.id_copia] then
                    maos_sel_nec = maos_sel_nec + maos_carta
                end
                if #prep_clausulas > 0 then
                    prep_por_copia_sel[#prep_por_copia_sel+1] = {copia=cp, clausulas=prep_clausulas}
                end
            end
            if maos_sel_nec > maos_max then addMotivo("hands_exceeded") end

            local bruto_sel = bruto_base + bonus_conc_opt
            local dados_sel = math.max(1, bruto_sel)
            local parcelas_sel = {}
            if #motivos_sel == 0 then
                local maos_livres_sel = maos_max - maos_sel_nec
                local bonus_sel = 0
                for _, grp in ipairs(prep_por_copia_sel) do
                    local melhor = nil
                    for _, cl in ipairs(grp.clausulas) do
                        local pr = type(cl.prerequisitos) == "table" and cl.prerequisitos or {}
                        local ok_ml = (pr.mao_livre == nil) or (((maos_livres_sel >= 1) and true or false) == pr.mao_livre)
                        if ok_ml then
                            if melhor == nil or (cl.quantidade or 0) > (melhor.quantidade or 0) then
                                melhor = cl
                            end
                        end
                    end
                    if melhor and not melhor.passivo and melhor.opcional ~= false then
                        bonus_sel = bonus_sel + (melhor.quantidade or 0)
                        parcelas_sel[#parcelas_sel+1] = {
                            id_copia=grp.copia.id_copia,
                            tts=grp.copia.tts,
                            clausula_id=melhor.id,
                            quantidade=melhor.quantidade or 0,
                            maos=melhor.maos or 0,
                        }
                    end
                end
                table.sort(parcelas_sel, function(a, b)
                    if a.tts ~= b.tts then return a.tts < b.tts end
                    return tostring(a.clausula_id) < tostring(b.clausula_id)
                end)
                bruto_sel = bruto_base + bonus_conc_opt + bonus_sel
                dados_sel = math.max(1, bruto_sel)
            end

            validacao_selecao = {
                solicitada=solicitada,
                valida=(#motivos_sel == 0) and true or false,
                motivos=motivos_sel,
                maos_necessarias=maos_sel_nec,
                maos_max=maos_max,
                maos_usadas_pre=maos_usadas_pre,
                maos_disponiveis=maos_disponiveis,
            }
            if #motivos_sel > 0 then
                if contemLista(motivos_sel, "invalid_target") then
                    validacao_selecao.recusa = "invalid_target"
                elseif contemLista(motivos_sel, "hands_exceeded") then
                    validacao_selecao.recusa = "hands_exceeded"
                else
                    validacao_selecao.recusa = motivos_sel[1]
                end
            else
                validacao_selecao.bruto_selecao = bruto_sel
                validacao_selecao.dados_selecao = dados_sel
                validacao_selecao.parcelas = parcelas_sel
            end
        end

        local janelas
        if acao_low == "atacar" then janelas = {"antes_atacar", "ao_atacar", "antes_teste"}
        elseif acao_low == "evadir" then janelas = {"ao_evadir", "antes_teste"}
        elseif acao_low == "defender" then janelas = {"ao_defender", "antes_teste"}
        elseif acao_low == "analisar" then janelas = {"ao_analisar", "antes_teste"}
        elseif acao_norm == "feitico" then janelas = {"ao_lancar_feitico", "antes_teste"}
        else janelas = {"antes_teste"}
        end

        local raw_cartas_input = type(estado.cartas) == "table" and estado.cartas or {}
        local avisos_cartas = {}
        local seen_hab = {}
        for _, jan in ipairs(janelas) do
            local ev_jan = copia(evento_base)
            ev_jan.janela = jan
            ev_jan.proficiencia = prof
            ev_jan.tipo_acao = acao_norm
            local gat = orqExecutarGatilhos({
                janela=jan,
                investigadores={{
                    id=tostring(estado.id or "atual"),
                    investigador=estado.investigador,
                    cartas=raw_cartas_input,
                    recursos=recursos_norm,
                    estado=estado_norm,
                    usos=usos,
                    evento=ev_jan,
                }},
            })
            if gat then
                for _, d in ipairs(gat.destaques_cartas or {}) do destaques_raw[#destaques_raw+1] = d end
                for _, pe in ipairs(gat.por_investigador or {}) do
                    for _, h in ipairs(pe.disponiveis or {}) do
                        if not seen_hab[h.id] then
                            seen_hab[h.id] = true
                            avisos_cartas[#avisos_cartas+1] = h
                        end
                    end
                end
            end
            if tem_copias_reservadas then
                for _, cp in ipairs(copias) do
                    if copias_reservadas[cp.id_copia] then
                        local m_card = cartaMaos(cp.tts)
                        if m_card > 0 then
                            local rec_res = copia(recursos_norm)
                            rec_res.maos_usadas = math.max(0, maos_usadas_pre - m_card)
                            local gat_res = orqExecutarGatilhos({
                                janela=jan,
                                investigadores={{
                                    id=tostring(estado.id or "atual"),
                                    investigador=estado.investigador,
                                    cartas={cp},
                                    recursos=rec_res,
                                    estado=estado_norm,
                                    usos=usos,
                                    evento=ev_jan,
                                }},
                            })
                            if gat_res then
                                for _, pe in ipairs(gat_res.por_investigador or {}) do
                                    for _, h in ipairs(pe.disponiveis or {}) do
                                        if h.tts == cp.tts and not seen_hab[h.id] then
                                            seen_hab[h.id] = true
                                            avisos_cartas[#avisos_cartas+1] = h
                                            destaques_raw[#destaques_raw+1] = h.tts
                                        end
                                    end
                                end
                            end
                        end
                    end
                end
            end
        end
        table.sort(avisos_cartas, function(a, b) return tostring(a.id) < tostring(b.id) end)

        local req_pendentes = {}
        for k in pairs(req_pendentes_set) do req_pendentes[#req_pendentes+1] = k end
        table.sort(req_pendentes)

        local out = {
            projecao_acervo_versao=proj_ver,
            acao=acao,
            proficiencia=prof,
            teste_impossivel=false,
            valor_base=valor_base,
            mod_monstro=mod_monstro,
            bonus_exausto=bonus_exausto,
            bonus_passivo=bonus_passivo,
            bonus_ativavel_max=best_bonus_opt,
            bonus_concentracao=bonus_conc,
            bruto_base=bruto_base,
            bruto_max=best_bruto,
            diferenca_apos_piso=best_dados - dados_base,
            dados_base=dados_base,
            dados_max=best_dados,
            maos_max=maos_max,
            maos_usadas_pre=maos_usadas_pre,
            maos_disponiveis=maos_disponiveis,
            maos_selecao_max=best_maos,
            selecao_max=best_selecao,
            empates_max=#alternativas_max,
            alternativas_max=alternativas_max,
            busca_incompleta=busca_incompleta and true or false,
            oportunidades_ajuste=oportunidades_ajuste,
            requisitos_pendentes=req_pendentes,
            avisos_cartas=avisos_cartas,
            destaques_cartas=orqSortUniqueNums(destaques_raw),
        }
        if busca_incompleta then out.dados_max_desconhecido = true end
        if validacao_selecao ~= nil then out.validacao_selecao = validacao_selecao end
        return out
    end

    function M.calcular_teste(estado, req)
        if type(estado) ~= "table" or type(req) ~= "table" then
            return nil, "Informe estado e requisição de teste"
        end
        local proj_ver = tonumber(base.orq_projecao_acervo_versao or (base.orquestrador_resumo and base.orquestrador_resumo.projecao_acervo_versao) or 0) or 0
        if proj_ver >= 1 then
            return calcularTesteProjecao(estado, req, proj_ver)
        end
        local acao = tostring(req.acao or "Teste")
        local acao_low = acao:lower()
        local mon = nil
        if req.monstro_tts ~= nil then
            local mn = tonumber(req.monstro_tts)
            if mn then mon = base.mundo_monstros[tostring(math.floor(mn))] end
        end

        local prof = req.proficiencia
        if type(prof) ~= "string" or prof == "" then
            if acao_low == "atacar" then
                prof = (mon and mon.ataque_proficiencia) or "Força"
            elseif acao_low == "evadir" then
                prof = (mon and mon.evasao_proficiencia) or "Observação"
            elseif acao_low == "defender" then
                prof = "Conhecimento"
            elseif acao_low == "analisar" then
                prof = "Observação"
            else
                prof = "Observação"
            end
        end

        local inv_st = estado.investigador ~= nil and base.orq_investigadores_stats[tostring(math.floor(tonumber(estado.investigador) or 0))] or nil
        local valor_base = (inv_st and type(inv_st[prof]) == "number") and inv_st[prof] or 2

        local mod_monstro = 0
        if type(req.mod_monstro) == "number" then
            mod_monstro = math.floor(req.mod_monstro)
        elseif mon then
            if acao_low == "atacar" and type(mon.ataque_mod) == "number" then
                mod_monstro = mon.ataque_mod
            elseif acao_low == "evadir" and type(mon.evasao_mod) == "number" then
                mod_monstro = mon.evasao_mod
            end
        end

        local bonus_exausto = 0
        local cartas = type(estado.cartas) == "table" and estado.cartas or {}
        local bonus_passivo = 0
        local bonus_ativavel_max = 0
        local destaques_raw = {}

        local function acao_combina(tag)
            if tag == "qualquer" or tag == nil then return true end
            if acao_low == "feitiço" or acao_low == "feitico" or acao_low == "lancar_feitico" then
                return tag == "feitico"
            end
            return tag == acao_low
        end

        local seen_cid = {}
        for _, cid in ipairs(cartas) do
            local n = tonumber(cid)
            if n and not seen_cid[n] then
                seen_cid[n] = true
                local info = base.orq_cartas_ativaveis[tostring(math.floor(n))]
                if info and type(info.modificadores) == "table" then
                    for _, b in ipairs(info.modificadores.bonus_dados or {}) do
                        local prof_ok = (b.proficiencia == "qualquer" or b.proficiencia == prof)
                        local acao_ok = acao_combina(b.acao)
                        if prof_ok and acao_ok then
                            if b.passivo == true then
                                bonus_passivo = bonus_passivo + (b.quantidade or 0)
                            else
                                bonus_ativavel_max = bonus_ativavel_max + (b.quantidade or 0)
                            end
                            destaques_raw[#destaques_raw+1] = n
                        end
                    end
                end
            end
        end

        local bonus_conc = 0
        local dados_base
        local dados_max
        if type(estado.concentracoes_por_prof) == "table" then
            local raw_cp = estado.concentracoes_por_prof[prof]
            if raw_cp == true then
                bonus_conc = 1
            elseif type(raw_cp) == "number" and raw_cp > 0 then
                bonus_conc = math.floor(raw_cp)
            end
            dados_base = math.max(1, valor_base + mod_monstro + bonus_exausto + bonus_passivo + bonus_conc)
            dados_max = math.max(dados_base, dados_base + bonus_ativavel_max)
        else
            if type(estado.concentracoes) == "number" and estado.concentracoes > 0 then
                bonus_conc = 1
            end
            dados_base = math.max(1, valor_base + mod_monstro + bonus_exausto + bonus_passivo)
            dados_max = math.max(dados_base, dados_base + bonus_ativavel_max + bonus_conc)
        end

        local janelas
        if acao_low == "atacar" then janelas = {"antes_atacar", "ao_atacar", "antes_teste"}
        elseif acao_low == "evadir" then janelas = {"ao_evadir", "antes_teste"}
        elseif acao_low == "defender" then janelas = {"ao_defender", "antes_teste"}
        elseif acao_low == "analisar" then janelas = {"ao_analisar", "antes_teste"}
        elseif acao_low == "feitiço" or acao_low == "feitico" or acao_low == "lancar_feitico" then
            janelas = {"ao_lancar_feitico", "antes_teste"}
        else
            janelas = {"antes_teste"}
        end

        local avisos_cartas = {}
        local seen_hab = {}
        for _, jan in ipairs(janelas) do
            local gat = orqExecutarGatilhos({
                janela=jan,
                investigadores={{
                    id=tostring(estado.id or "atual"),
                    investigador=estado.investigador,
                    cartas=cartas,
                    usos=estado.usos or {},
                    evento={janela=jan, proficiencia=prof, tipo_acao=acao_low},
                }},
            })
            if gat then
                for _, d in ipairs(gat.destaques_cartas or {}) do destaques_raw[#destaques_raw+1] = d end
                for _, pe in ipairs(gat.por_investigador or {}) do
                    for _, h in ipairs(pe.disponiveis or {}) do
                        if not seen_hab[h.id] then
                            seen_hab[h.id] = true
                            avisos_cartas[#avisos_cartas+1] = h
                        end
                    end
                end
            end
        end
        table.sort(avisos_cartas, function(a, b) return tostring(a.id) < tostring(b.id) end)

        return {
            acao=acao,
            proficiencia=prof,
            valor_base=valor_base,
            mod_monstro=mod_monstro,
            bonus_exausto=bonus_exausto,
            bonus_passivo=bonus_passivo,
            bonus_ativavel_max=bonus_ativavel_max,
            bonus_concentracao=bonus_conc,
            dados_base=dados_base,
            dados_max=dados_max,
            avisos_cartas=avisos_cartas,
            destaques_cartas=orqSortUniqueNums(destaques_raw),
        }
    end
end

-- ==================== CÉREBRO UNIVERSAL v11: IR CANÔNICO, CÓDICE POR LADO E BARRAMENTO DE EVENTOS ====================

local function v11ResolveCodiceEntry(tts_ou_numero)
    local n = tonumber(tts_ou_numero)
    if not n then return nil end
    n = math.floor(n)
    local direto = base.orq_codice_por_tts[tostring(n)]
    if direto then return direto end
    local tts = base.arquivo[n]
    if tts ~= nil then
        return base.orq_codice_por_tts[tostring(math.floor(tonumber(tts)))]
    end
    return nil
end

local function v11EventosDeOps(ops)
    local seen = {}
    local out = {}
    local cat = base.orq_catalogo_operacoes or {}
    for _, op in ipairs(ops or {}) do
        if type(op) == "table" and type(op.op) == "string" then
            local meta = cat[op.op]
            if meta and type(meta.eventos_em_cadeia) == "table" then
                for _, ev in ipairs(meta.eventos_em_cadeia) do
                    if not seen[ev] then
                        seen[ev] = true
                        out[#out+1] = ev
                    end
                end
            end
        end
    end
    table.sort(out)
    return out
end

local function v11AvaliarCondEval(ce, mesa)
    if type(ce) ~= "table" then return false, "condicao_invalida" end
    if ce.tipo == "imediato" then return true, "imediato" end
    if type(mesa) ~= "table" then return false, "sem_estado_mesa" end
    if ce.tipo == "comparacao" then
        local v = tonumber(mesa[ce.campo])
        if v == nil then return false, "campo_ausente:" .. tostring(ce.campo) end
        local alvo = tonumber(ce.valor) or 0
        local op = ce.operador
        local ok = false
        if op == ">=" then ok = (v >= alvo)
        elseif op == "<=" then ok = (v <= alvo)
        elseif op == "==" then ok = (v == alvo)
        elseif op == ">" then ok = (v > alvo)
        elseif op == "<" then ok = (v < alvo) end
        return ok, ok and "atendida" or "nao_atendida"
    end
    local g = tostring(ce.gatilho or "")
    if mesa[g] == true then return true, "flag_ativa" end
    if type(mesa.eventos) == "table" then
        for _, e in ipairs(mesa.eventos) do
            if e == g then return true, "evento_presente" end
        end
    end
    return false, "aguardando_evento:" .. g
end

local function v11ResolverNumeroCardTts(op_row)
    local out = copia(op_row)
    if type(out.numero) == "number" and out.card_tts == nil then
        local t = base.arquivo[math.floor(out.numero)]
        if t ~= nil then out.card_tts = math.floor(tonumber(t)) end
    end
    return out
end

local function v11NormalizarEventoNome(ev_raw)
    local s = tostring(ev_raw or "")
    local cfg = base.orq_eventos_janelas or {}
    local evs = cfg.eventos or {}
    local als = cfg.aliases or {}
    if evs[s] ~= nil then return s, copia(evs[s]) end
    local ali = als[s]
    if ali ~= nil and evs[ali] ~= nil then return ali, copia(evs[ali]) end
    return s, {s}
end

local function v11TraduzirPassoGenerico(p, mapa_tipo, extra_tag)
    local pt = type(p) == "table" and tostring(p.tipo or "") or tostring(p or "")
    local op_id = (mapa_tipo and mapa_tipo[pt]) or "registrar_efeito_passivo"
    local row = {op=op_id, origem_tipo=pt}
    if extra_tag then row.fonte = extra_tag end
    if type(p) == "table" then
        for k, v in pairs(p) do
            if k ~= "tipo" then row[k] = copia(v) end
        end
        if type(row.numero) == "number" and row.card_tts == nil then
            local t = base.arquivo[math.floor(row.numero)]
            if t ~= nil then row.card_tts = math.floor(tonumber(t)) end
        end
        if op_id == "receber_condicao" and row.card_tts == nil and type(row.nome) == "string" then
            local pool = (base.orq_pool_condicoes or {})[row.nome]
            if pool then
                row.card_tts_pool = copia(pool.card_tts_pool)
                row.lado_inicial = pool.lado_inicial
                row.oculta = pool.oculta
            end
        elseif op_id == "receber_condicao" and row.card_tts == nil and type(row.condicao) == "string" then
            local pool = (base.orq_pool_condicoes or {})[row.condicao]
            if pool then
                row.card_tts_pool = copia(pool.card_tts_pool)
                row.lado_inicial = pool.lado_inicial
                row.oculta = pool.oculta
            end
        end
    end
    return row
end

local function v11SortUniqueNums(arr)
    return orqSortUniqueNums(arr)
end

local function v11CollectProximas(ops)
    local raw = {}
    for _, op in ipairs(ops or {}) do
        if type(op) == "table" then
            if type(op.card_tts) == "number" then raw[#raw+1] = op.card_tts end
            if type(op.card_ids) == "table" then
                for _, cid in ipairs(op.card_ids) do
                    if type(cid) == "number" then raw[#raw+1] = cid end
                end
            end
        end
    end
    return v11SortUniqueNums(raw)
end

function M.inspecionar_carta_codice(tts_ou_numero, lado, estado_mesa)
    local entry = v11ResolveCodiceEntry(tts_ou_numero)
    if not entry then return nil, "Carta de códice desconhecida" end
    local ld = (lado == "Back") and "Back" or "Face"
    local spec = entry.lados and entry.lados[ld]
    if not spec then return nil, "Lado de códice indisponível" end
    local mesa = type(estado_mesa) == "table" and estado_mesa or {}

    local confirmacoes = {}
    if type(spec.ao_entrar_ou_virar) == "table" and #spec.ao_entrar_ou_virar > 0 then
        local ops = {}
        for i, o in ipairs(spec.ao_entrar_ou_virar) do ops[i] = v11ResolverNumeroCardTts(o) end
        confirmacoes[#confirmacoes+1] = {
            id="ao_virar",
            tipo="entrada_ou_virar",
            disparado=true,
            motivo="ao_virar",
            rotulo=spec.confirmacao_rotulo or ("Confirmar #" .. tostring(entry.numero) .. " (" .. ld .. ")"),
            ops=ops,
            proximas_cartas=v11CollectProximas(ops),
            eventos_em_cadeia=v11EventosDeOps(ops),
        }
    end
    for _, g in ipairs(spec.gatilhos_estado or {}) do
        local ok_g, motivo_g = v11AvaliarCondEval(g.condicao_eval, mesa)
        local ops = {}
        for i, o in ipairs(g.ops or {}) do ops[i] = v11ResolverNumeroCardTts(o) end
        confirmacoes[#confirmacoes+1] = {
            id=g.id,
            tipo="gatilho",
            gatilho=g.gatilho,
            disparado=ok_g and true or false,
            motivo=motivo_g,
            rotulo=g.rotulo or ("Gatilho " .. tostring(g.gatilho)),
            ops=ops,
            proximas_cartas=v11CollectProximas(ops),
            eventos_em_cadeia=v11EventosDeOps(ops),
        }
    end

    local escolhas = {}
    for _, ch in ipairs(spec.escolhas or {}) do
        local opcoes = {}
        for _, opc in ipairs(ch.opcoes or {}) do
            local ops = {}
            for i, o in ipairs(opc.ops or {}) do ops[i] = v11ResolverNumeroCardTts(o) end
            local disp = true
            if type(opc.condicao) == "string" and opc.condicao ~= "" then
                local ce_c = nil
                local cm, cop, cval = opc.condicao:match("^([a-z_]+)%s*([><=!]+)%s*(%d+)$")
                if cm then ce_c = {tipo="comparacao", campo=cm, operador=cop, valor=tonumber(cval)} end
                if ce_c and type(estado_mesa) == "table" and mesa[cm] ~= nil then
                    disp = v11AvaliarCondEval(ce_c, mesa)
                end
            end
            opcoes[#opcoes+1] = {
                id=opc.id,
                rotulo=opc.rotulo,
                disponivel=disp and true or false,
                ops=ops,
                proximas_cartas=v11CollectProximas(ops),
            }
        end
        escolhas[#escolhas+1] = {
            id=ch.id,
            modo=ch.modo,
            descricao=ch.descricao,
            opcoes=opcoes,
        }
    end

    local epico_out = nil
    if type(entry.epico) == "table" then
        epico_out = copia(entry.epico)
        local ini = tonumber(mesa.iniciais)
        if ini and ini >= 1 and ini <= 6 then
            local marcas = tonumber(mesa.marcadores) or 0
            local pen = (entry.numero == 19) and (2 * marcas) or ((entry.numero == 40) and (3 * marcas) or 0)
            epico_out.vida_calculada = math.max(0, (epico_out.vida_base or 0) + (epico_out.elite or 0) * math.floor(ini) - pen)
        end
    end

    local resp = {
        tts=entry.tts,
        numero=entry.numero,
        nome=entry.nome,
        cenario=entry.cenario,
        role=entry.role,
        lado=ld,
        papel_lado=spec.papel or entry.role,
        confirmacoes_pendentes=confirmacoes,
        escolhas_disponiveis=escolhas,
        acoes_disponiveis=copia(spec.acoes or {}),
        proximas_cartas_tts=copia(spec.proximas_cartas_tts or {}),
    }
    if epico_out ~= nil then resp.epico = epico_out end
    return resp
end

function M.confirmar_passo_codice(tts_ou_numero, lado, selecao, estado_mesa)
    local insp, ierr = M.inspecionar_carta_codice(tts_ou_numero, lado, estado_mesa)
    if not insp then return nil, ierr end
    if type(selecao) ~= "table" or type(selecao.tipo) ~= "string" then
        return nil, "Informe selecao com tipo"
    end
    local ops = {}
    local rotulo = ""
    local st = selecao.tipo

    if st == "entrada_ou_virar" then
        for _, c in ipairs(insp.confirmacoes_pendentes) do
            if c.tipo == "entrada_ou_virar" then
                ops = copia(c.ops)
                rotulo = c.rotulo
                break
            end
        end
        if #ops == 0 then return nil, "Lado sem operações de entrada/virada" end
    elseif st == "gatilho" then
        local found = false
        for _, c in ipairs(insp.confirmacoes_pendentes) do
            if c.tipo == "gatilho" and c.id == selecao.id then
                ops = copia(c.ops)
                rotulo = c.rotulo
                found = true
                break
            end
        end
        if not found then return nil, "Gatilho não encontrado neste lado" end
    elseif st == "escolha" then
        local found = false
        for _, ch in ipairs(insp.escolhas_disponiveis) do
            if ch.id == selecao.id then
                for _, opc in ipairs(ch.opcoes) do
                    if opc.id == selecao.opcao_id then
                        ops = copia(opc.ops)
                        rotulo = opc.rotulo
                        found = true
                        break
                    end
                end
            end
        end
        if not found then return nil, "Escolha/opção não encontrada neste lado" end
    elseif st == "acao" then
        local found = false
        for _, ac in ipairs(insp.acoes_disponiveis) do
            if ac.id == selecao.id then
                for _, co in ipairs(ac.custo_ops or {}) do ops[#ops+1] = copia(co) end
                if selecao.passou == false then
                    for _, fo in ipairs(ac.falha_ops or {}) do ops[#ops+1] = copia(fo) end
                else
                    for _, so in ipairs(ac.sucesso_ops or {}) do ops[#ops+1] = copia(so) end
                end
                rotulo = ac.rotulo
                found = true
                break
            end
        end
        if not found then return nil, "Ação não encontrada neste lado" end
    else
        return nil, "Tipo de seleção inválido"
    end

    local evs = v11EventosDeOps(ops)
    local has_cod = false
    for _, e in ipairs(evs) do if e == "alterar_codice" then has_cod = true break end end
    if not has_cod then
        evs[#evs+1] = "alterar_codice"
        table.sort(evs)
    end

    return {
        ok=true,
        tts=insp.tts,
        numero=insp.numero,
        lado=insp.lado,
        rotulo=rotulo,
        operacoes=ops,
        proximas_cartas_tts=v11CollectProximas(ops),
        eventos_em_cadeia=evs,
    }
end

function M.normalizar_reacao_codice(chave, mesa)
    local r, err = M.codice(chave, mesa)
    if not r then return nil, err end
    local mapa = (base.orq_mapas_canonicos or {}).passos_codice_lua or {}
    local reacoes_out = {}
    local ops_totais = {}
    for _, rc in ipairs(r.reacoes or {}) do
        local ops_rc = {}
        for _, p in ipairs(rc.passos or {}) do
            local op_r = v11TraduzirPassoGenerico(p, mapa, "codice:" .. tostring(rc.carta))
            ops_rc[#ops_rc+1] = op_r
            ops_totais[#ops_totais+1] = op_r
        end
        reacoes_out[#reacoes_out+1] = {
            carta=rc.carta,
            motivo=rc.motivo,
            operacoes=ops_rc,
            eventos_em_cadeia=v11EventosDeOps(ops_rc),
        }
    end
    return {
        cenario=chave,
        reacoes=reacoes_out,
        total_reacoes=#reacoes_out,
        operacoes_canonicas=ops_totais,
        proximas_cartas_tts=v11CollectProximas(ops_totais),
    }
end

function M.compilar_habilidade(ability_id, contexto)
    local r, err = M.ativar_habilidade(ability_id, contexto)
    if not r then return nil, err end
    if not r.ok then
        return {
            ok=false,
            id=r.id,
            motivos=copia(r.motivos or {}),
            custos_ops={},
            efeitos_ops={},
            eventos_em_cadeia={},
        }
    end
    local mc = base.orq_mapas_canonicos or {}
    local mcust = mc.custos_habilidade or {}
    local mef = mc.efeitos_habilidade or {}
    local custos_ops = {}
    for _, cu in ipairs(r.custos_aplicados or {}) do
        custos_ops[#custos_ops+1] = v11TraduzirPassoGenerico(cu, mcust, "custo:" .. r.id)
    end
    local efeitos_ops = {}
    for _, ef in ipairs(r.efeitos or {}) do
        efeitos_ops[#efeitos_ops+1] = v11TraduzirPassoGenerico(ef, mef, "efeito:" .. r.id)
    end
    local tudo = {}
    for _, o in ipairs(custos_ops) do tudo[#tudo+1] = o end
    for _, o in ipairs(efeitos_ops) do tudo[#tudo+1] = o end
    return {
        ok=true,
        id=r.id,
        tts=r.tts,
        nome_carta=r.nome_carta,
        nome_habilidade=r.nome_habilidade,
        opcional=r.opcional and true or false,
        custos_ops=custos_ops,
        efeitos_ops=efeitos_ops,
        registrar_uso=copia(r.registrar_uso),
        eventos_em_cadeia=v11EventosDeOps(tudo),
        aviso=r.aviso,
    }
end

function M.planejar_spawn_monstro(tts, estado_mesa)
    local m, merr = M.monstro(tts)
    if not m then return nil, merr end
    local mesa = type(estado_mesa) == "table" and estado_mesa or {}
    local iniciais = (type(mesa.iniciais) == "number" and mesa.iniciais >= 1 and mesa.iniciais <= 6) and math.floor(mesa.iniciais) or 1
    local vida_res = M.avaliar_monstro(tts, {acao="calcular_vida", iniciais=iniciais})
    local ap_res = M.avaliar_monstro(tts, {acao="aparecer", investigadores=mesa.investigadores})
    local destino = ap_res.destino
    local espaco_resolvido = ""
    if destino == "espaco_instavel" then
        if type(mesa.instaveis) == "table" and type(mesa.instaveis[1]) == "string" then
            espaco_resolvido = mesa.instaveis[1]
        elseif type(mesa.cenario) == "string" and base.cenarios[mesa.cenario] then
            espaco_resolvido = base.cenarios[mesa.cenario].inicio
        end
    elseif destino == "maior_perdicao" and type(mesa.espaco_maior_perdicao) == "string" then
        espaco_resolvido = mesa.espaco_maior_perdicao
    elseif (destino == "rua_mais_proxima_lider" or destino == "rua_mais_proxima_presa") and type(mesa.rua_mais_proxima) == "string" then
        espaco_resolvido = mesa.rua_mais_proxima
    end
    local ops = {
        {
            op="spawn_monstro",
            card_tts=m.tts,
            nome=m.nome,
            destino_regra=destino,
            espaco=espaco_resolvido,
            vida_total=vida_res.vida_total or 0,
            encoberto=(ap_res.passos[1] and ap_res.passos[1].encoberto == true) and true or false,
            enorme=(ap_res.passos[1] and ap_res.passos[1].enorme == true) and true or false,
            elusivo=(ap_res.passos[1] and ap_res.passos[1].elusivo == true) and true or false,
        }
    }
    return {
        tts=m.tts,
        nome=m.nome,
        destino_regra=destino,
        espaco=espaco_resolvido,
        vida_total=vida_res.vida_total or 0,
        espolio=(m.espolio == true) and true or false,
        operacoes_canonicas=ops,
        passos=copia(ap_res.passos),
        avisos=copia(ap_res.avisos),
        eventos_em_cadeia={"surgir_monstro"},
    }
end

function M.resolver_evento_monstro(tts, tipo_evento, estado_mesa)
    local m, merr = M.monstro(tts)
    if not m then return nil, merr end
    local mesa = type(estado_mesa) == "table" and estado_mesa or {}
    local ev_res, eerr = M.avaliar_monstro(tts, {acao="evento", evento=tipo_evento, dano=mesa.dano})
    if not ev_res then return nil, eerr end
    local mmon = (base.orq_mapas_canonicos or {}).passos_monstro or {}
    local ops = {}
    if tipo_evento == "apos_derrotar" and m.espolio == true then
        ops[#ops+1] = {op="alterar_espolio", acao="ganhar", quantidade=1, fonte="regra_403_7"}
    end
    for _, p in ipairs(ev_res.passos or {}) do
        ops[#ops+1] = v11TraduzirPassoGenerico(p, mmon, "monstro:" .. tostring(m.tts))
    end
    return {
        tts=m.tts,
        nome=m.nome,
        evento=tipo_evento,
        bloqueado=ev_res.bloqueado and true or false,
        motivo_bloqueio=ev_res.motivo_bloqueio or "",
        operacoes_canonicas=ops,
        avisos=copia(ev_res.avisos or {}),
        eventos_em_cadeia=v11EventosDeOps(ops),
    }
end

function M.despachar_evento(estado_mesa, evento)
    if type(evento) ~= "table" or (type(evento.tipo) ~= "string" and type(evento.janela) ~= "string") then
        return nil, "Informe evento com tipo ou janela"
    end
    local mesa = type(estado_mesa) == "table" and estado_mesa or {}
    local ev_raw = type(evento.tipo) == "string" and evento.tipo or evento.janela
    local ev_canon, janelas = v11NormalizarEventoNome(ev_raw)
    local invs = type(mesa.investigadores) == "table" and mesa.investigadores or {}

    local mc = base.orq_mapas_canonicos or {}
    local mcond = mc.passos_condicao or {}
    local mmon = mc.passos_monstro or {}
    local mef = mc.efeitos_habilidade or {}
    local mcust = mc.custos_habilidade or {}

    local hab_disp = {}
    local destaques_raw = {}
    local reacoes_cond = {}
    local ops_auto = {}

    local inv_sorted = {}
    for i, inv in ipairs(invs) do inv_sorted[i] = inv end
    table.sort(inv_sorted, function(a, b) return tostring(a.id or "") < tostring(b.id or "") end)

    for _, inv in ipairs(inv_sorted) do
        local seen_hid = {}
        for _, jan in ipairs(janelas) do
            local ev_j = copia(evento)
            ev_j.janela = jan
            local av = M.avisos({
                investigador=inv.investigador,
                cartas=copia(inv.cartas or {}),
                recursos=copia(inv.recursos or {}),
                estado=copia(inv.estado or {}),
                usos=copia(inv.usos or {}),
                evento=ev_j,
            })
            if av then
                for _, h in ipairs(av.disponiveis or {}) do
                    if not seen_hid[h.id] then
                        seen_hid[h.id] = true
                        destaques_raw[#destaques_raw+1] = h.tts
                        local c_ops = {}
                        for _, cu in ipairs(h.custos or {}) do c_ops[#c_ops+1] = v11TraduzirPassoGenerico(cu, mcust, "custo:" .. h.id) end
                        local e_ops = {}
                        for _, ef in ipairs(h.efeitos or {}) do e_ops[#e_ops+1] = v11TraduzirPassoGenerico(ef, mef, "efeito:" .. h.id) end
                        hab_disp[#hab_disp+1] = {
                            investigador_id=tostring(inv.id or "atual"),
                            id=h.id,
                            tts=h.tts,
                            nome_carta=h.nome_carta,
                            nome_habilidade=h.nome_habilidade,
                            opcional=h.opcional and true or false,
                            janela=jan,
                            custos_ops=c_ops,
                            efeitos_ops=e_ops,
                            aviso=h.aviso,
                        }
                    end
                end
            end
        end

        for _, cond in ipairs(inv.condicoes_ativas or {}) do
            if type(cond) == "table" and cond.tts ~= nil then
                local cr = M.avaliar_condicao(cond.tts, {
                    lado=cond.lado,
                    evento=ev_raw,
                    condicao=evento.condicao,
                    ficha_mito=evento.ficha_mito,
                    sucessos=evento.sucessos,
                    dados=evento.dados,
                    virada_nesta_fase=cond.virada_nesta_fase,
                    tem_fatigado=cond.tem_fatigado,
                    tem_bencao_sombria=cond.tem_bencao_sombria,
                })
                if cr and ((cr.passos and #cr.passos > 0) or cr.descartar or cr.virar ~= "") then
                    local c_ops = {}
                    for _, p in ipairs(cr.passos or {}) do
                        local op_c = v11TraduzirPassoGenerico(p, mcond, "condicao:" .. tostring(cr.tts))
                        c_ops[#c_ops+1] = op_c
                        ops_auto[#ops_auto+1] = op_c
                    end
                    reacoes_cond[#reacoes_cond+1] = {
                        investigador_id=tostring(inv.id or "atual"),
                        tts=cr.tts,
                        titulo=cr.titulo,
                        virar=cr.virar,
                        descartar=cr.descartar,
                        operacoes=c_ops,
                        avisos=copia(cr.avisos or {}),
                    }
                end
            end
        end
    end

    local reacoes_mon = {}
    local ev_mon = ev_raw
    if ev_canon == "engajar_monstro" then ev_mon = "ao_engajar"
    elseif ev_canon == "derrotar_monstro" then ev_mon = "apos_derrotar"
    elseif ev_canon == "causar_dano_monstro" then ev_mon = "apos_dano_monstro" end
    for _, mo in ipairs(mesa.monstros or {}) do
        if type(mo) == "table" and mo.tts ~= nil then
            local mr = M.avaliar_monstro(mo.tts, {acao="evento", evento=ev_mon, dano=evento.dano})
            if mr and ((mr.passos and #mr.passos > 0) or mr.bloqueado) then
                local m_ops = {}
                for _, p in ipairs(mr.passos or {}) do
                    m_ops[#m_ops+1] = v11TraduzirPassoGenerico(p, mmon, "monstro:" .. tostring(mr.tts))
                end
                reacoes_mon[#reacoes_mon+1] = {
                    id=tostring(mo.id or mr.tts),
                    tts=mr.tts,
                    bloqueado=mr.bloqueado and true or false,
                    motivo_bloqueio=mr.motivo_bloqueio or "",
                    operacoes=m_ops,
                    avisos=copia(mr.avisos or {}),
                }
            end
        end
    end

    local reacoes_globais = {}
    if ev_canon == "colocar_perdicao" or ev_canon == "remover_perdicao" then
        if type(evento.perdicao_espaco) == "number" and evento.perdicao_espaco >= 4 then
            local gr = M.global({evento={tipo="surto", espaco=evento.espaco or "", vizinhanca=evento.vizinhanca or "", perdicao_espaco=evento.perdicao_espaco}})
            if gr then
                for _, rc in ipairs(gr.reacoes or {}) do reacoes_globais[#reacoes_globais+1] = rc end
            end
        end
        if type(evento.perdicao_vizinhanca) == "number" then
            local ga = M.global({evento={tipo="anomalia", vizinhanca=evento.vizinhanca or "", perdicao_espaco=evento.perdicao_espaco or 0, perdicao_vizinhanca=evento.perdicao_vizinhanca, anomalia_ativa=(evento.anomalia_ativa == true), nova_perdicao=evento.nova_perdicao or 0}})
            if ga then
                for _, rc in ipairs(ga.reacoes or {}) do reacoes_globais[#reacoes_globais+1] = rc end
            end
            if evento.perdicao_vizinhanca >= 6 then
                local gt = M.global({evento={tipo="terror", vizinhanca=evento.vizinhanca or "", perdicao_vizinhanca=evento.perdicao_vizinhanca, baralho_vazio=(evento.baralho_vazio == true)}})
                if gt then
                    for _, rc in ipairs(gt.reacoes or {}) do reacoes_globais[#reacoes_globais+1] = rc end
                end
            end
        end
    end

    local reacoes_codice = {}
    if type(mesa.cenario) == "string" and type(mesa.codice_estado) == "table" then
        local norm_c = M.normalizar_reacao_codice(mesa.cenario, mesa.codice_estado)
        if norm_c then reacoes_codice = norm_c.reacoes end
    end

    local destaques = v11SortUniqueNums(destaques_raw)
    return {
        evento_recebido=ev_raw,
        evento=ev_canon,
        janelas_consultadas=janelas,
        operacoes_automaticas=ops_auto,
        habilidades_disponiveis=hab_disp,
        destaques_cartas=destaques,
        reacoes_condicoes=reacoes_cond,
        reacoes_monstros=reacoes_mon,
        reacoes_globais=reacoes_globais,
        reacoes_codice=reacoes_codice,
        pausar_para_decisao=(#hab_disp > 0 or #reacoes_globais > 0 or #reacoes_codice > 0) and true or false,
    }
end

-- ==================== MANIPULAÇÃO DE FACES E PÓS-TESTE (CONTRATO 0.1.0 · F01–F13) ====================

;(function()
    local function manipNormAcao(raw)
        local low = tostring(raw or ""):match("^%s*(.-)%s*$"):lower()
        if low == "feitiço" or low == "feitico" or low == "lancar_feitico" then return "feitico" end
        return low
    end

    local function manipContem(lista, alvo)
        if type(lista) ~= "table" then return false end
        for _, v in ipairs(lista) do
            if v == alvo then return true end
        end
        return false
    end

    local function manipOwnedInfo(estado_inv)
        local owned = {}
        local lados = {}
        local function add(item)
            if type(item) == "number" then
                local n = math.floor(item)
                owned[n] = true
                if lados[n] == nil then lados[n] = "Face" end
            elseif type(item) == "table" and item.tts ~= nil then
                local n = tonumber(item.tts)
                if n then
                    n = math.floor(n)
                    owned[n] = true
                    lados[n] = item.lado or "Face"
                end
            end
        end
        if type(estado_inv) == "table" then
            if type(estado_inv.cartas) == "table" then
                for _, c in ipairs(estado_inv.cartas) do add(c) end
            end
            if estado_inv.investigador ~= nil then add(tonumber(estado_inv.investigador)) end
        end
        return owned, lados
    end

    local function manipNormalizarRecursos(estado_inv, owned)
        local r = (type(estado_inv) == "table" and type(estado_inv.recursos) == "table") and estado_inv.recursos or {}
        local maos_max = r.maos_max ~= nil and math.floor(tonumber(r.maos_max) or 2) or (2 + (owned[43100] and 1 or 0))
        local maos_usadas = 0
        if r.maos_usadas ~= nil then
            maos_usadas = math.max(0, math.floor(tonumber(r.maos_usadas) or 0))
        elseif r.maos_livres ~= nil then
            maos_usadas = math.max(0, maos_max - math.floor(tonumber(r.maos_livres) or 0))
        end
        local out = copia(r)
        out.pistas = tonumber(r.pistas) or 0
        out.concentracoes = type(r.concentracoes) == "table" and copia(r.concentracoes) or {}
        out.maos_max = maos_max
        out.maos_usadas = maos_usadas
        return out
    end

    local function manipDetectCondicoes(estado_inv)
        local abencoado, amaldicoado, fatigado = false, false, false
        if type(estado_inv) == "table" then
            for _, c in ipairs(estado_inv.condicoes_ativas or {}) do
                if type(c) == "table" then
                    local t = tonumber(c.tts)
                    local ld = c.lado or "Face"
                    if t == 589700 and ld == "Face" then abencoado = true end
                    if t == 589700 and ld == "Back" then amaldicoado = true end
                    if t == 103200 and ld == "Back" then fatigado = true end
                end
            end
            local est = type(estado_inv.estado) == "table" and estado_inv.estado or {}
            local conds_est = type(est.condicoes) == "table" and est.condicoes or {}
            if manipContem(conds_est, "Abençoado") then abencoado = true end
            if manipContem(conds_est, "Amaldiçoado") then amaldicoado = true end
            if manipContem(conds_est, "Fatigado") then fatigado = true end
        end
        return {abencoado=abencoado, amaldicoado=amaldicoado, fatigado=fatigado}
    end

    local function manipAvaliarFacesEstado(estado_inv, resultado_teste)
        local owned, lados = manipOwnedInfo(estado_inv)
        local rec = manipNormalizarRecursos(estado_inv, owned)
        local conds = manipDetectCondicoes(estado_inv)
        local tipo_acao = manipNormAcao(resultado_teste.tipo_acao or resultado_teste.acao or "")

        local limiar = 5
        if type(resultado_teste.limiar) == "number" then
            limiar = math.floor(resultado_teste.limiar)
        elseif type(resultado_teste.threshold) == "number" then
            limiar = math.floor(resultado_teste.threshold)
        elseif owned[703700] then
            limiar = 6
        elseif owned[565616] then
            limiar = 4
        elseif conds.abencoado then
            limiar = 4
        elseif conds.amaldicoado then
            limiar = 6
        end

        local sel_raw = type(resultado_teste.selected) == "table" and resultado_teste.selected or (type(resultado_teste.selecao) == "table" and resultado_teste.selecao or nil)
        local sel_set = nil
        if sel_raw ~= nil then
            sel_set = {}
            for _, x in ipairs(sel_raw) do
                if type(x) == "number" then
                    sel_set[math.floor(x)] = true
                elseif type(x) == "string" then
                    sel_set[x] = true
                    local pref = x:match("^([^:]+):")
                    local mt = tonumber(pref)
                    if mt then sel_set[math.floor(mt)] = true end
                elseif type(x) == "table" and x.tts ~= nil then
                    local mt = tonumber(x.tts)
                    if mt then sel_set[math.floor(mt)] = true end
                end
            end
        end
        local res_set = {}
        if type(resultado_teste.copias_reservadas) == "table" then
            for _, x in ipairs(resultado_teste.copias_reservadas) do
                local mt = type(x) == "table" and tonumber(x.tts) or tonumber(x)
                if mt then res_set[math.floor(mt)] = true end
            end
        end
        local maos_livres = math.max(0, rec.maos_max - rec.maos_usadas)

        local owned_sorted = {}
        for tid in pairs(owned) do owned_sorted[#owned_sorted+1] = tid end
        table.sort(owned_sorted)

        local seis_duplo = false
        for _, tid in ipairs(owned_sorted) do
            local info = base.orq_cartas_ativaveis[tostring(tid)]
            if info then
                for _, cl in ipairs(info.clausulas_teste or {}) do
                    if cl.efeito_tipo == "seis_vale_dois_sucessos" then
                        local ac_ok = (cl.acao == "qualquer" or cl.acao == tipo_acao)
                        if ac_ok then
                            local sel_ok = (sel_set == nil) or sel_set[tid] or sel_set[cl.id]
                            local maos_ok = res_set[tid] or ((cl.maos or 0) <= maos_livres)
                            if sel_ok and maos_ok then
                                seis_duplo = true
                                break
                            end
                        end
                    end
                end
            end
            if seis_duplo then break end
        end

        local src_list = {}
        if type(resultado_teste.dados) == "table" then src_list = resultado_teste.dados
        elseif type(resultado_teste.faces) == "table" then src_list = resultado_teste.faces end

        local dados = {}
        local faces_naturais = {}
        local faces_efetivas = {}
        local contribuicoes = {}
        local alertas_regra = {}
        local soma_contrib = 0
        local tem_dado_falha = false
        local dado_menor_que_6 = false
        local rolou_um = false
        local dados_ativos = 0

        for i, item in ipairs(src_list) do
            local die_id = "d" .. tostring(i)
            local generation = 0
            local rolled_face = 1
            local adjustments = {}
            local ativo = true
            local historico = nil

            if type(item) == "number" then
                rolled_face = math.floor(item)
            elseif type(item) == "table" then
                if type(item.dieId) == "string" and item.dieId ~= "" then die_id = item.dieId end
                if type(item.generation) == "number" then generation = math.floor(item.generation) end
                if type(item.rolledFace) == "number" then rolled_face = math.floor(item.rolledFace)
                elseif type(item.face) == "number" then rolled_face = math.floor(item.face) end
                if type(item.adjustments) == "table" then
                    for _, a in ipairs(item.adjustments) do
                        adjustments[#adjustments+1] = {
                            fonte=tostring(a.fonte or ""),
                            valor=math.floor(tonumber(a.valor) or 0),
                            geracao=math.floor(tonumber(a.geracao ~= nil and a.geracao or generation) or 0),
                        }
                    end
                end
                ativo = (item.ativo ~= false) and true or false
                if type(item.historico) == "table" and #item.historico > 0 then
                    historico = copia(item.historico)
                end
            end

            local delta = 0
            for _, a in ipairs(adjustments) do delta = delta + a.valor end
            local effective_face = rolled_face + delta
            local is_success = (ativo and effective_face >= limiar) and true or false
            local success_count = 0
            if ativo and is_success then
                success_count = (seis_duplo and effective_face == 6) and 2 or 1
            end
            if ativo and effective_face > 6 and seis_duplo and not manipContem(alertas_regra, "face_acima_6_gatilho_exato") then
                alertas_regra[#alertas_regra+1] = "face_acima_6_gatilho_exato"
            end

            local row = {
                dieId=die_id,
                generation=generation,
                rolledFace=rolled_face,
                adjustments=adjustments,
                effectiveFace=effective_face,
                isSuccess=is_success,
                successCount=success_count,
                ativo=ativo,
            }
            if historico ~= nil then row.historico = historico end
            dados[#dados+1] = row

            if ativo then
                dados_ativos = dados_ativos + 1
                faces_naturais[#faces_naturais+1] = rolled_face
                faces_efetivas[#faces_efetivas+1] = effective_face
                contribuicoes[#contribuicoes+1] = success_count
                soma_contrib = soma_contrib + success_count
                if not is_success then tem_dado_falha = true end
                if effective_face < 6 then dado_menor_que_6 = true end
                if effective_face == 1 then rolou_um = true end
            end
        end

        local sucessos_extras = 0
        if type(resultado_teste.sucessos_extras) == "number" then
            sucessos_extras = math.max(0, math.floor(resultado_teste.sucessos_extras))
        end
        local sucessos = soma_contrib + sucessos_extras
        local passou = (sucessos >= 1) and true or false

        local obrigatorios_pendentes = {}
        for _, tid in ipairs(owned_sorted) do
            local info = base.orq_cartas_ativaveis[tostring(tid)]
            if info then
                for _, cl in ipairs(info.clausulas_teste or {}) do
                    if cl.papel == "ajuste_face" and cl.opcional == false and cl.efeito_tipo == "somar_dado" and cl.quantidade_simbolica == "todos" then
                        if manipContem(cl.janelas, "apos_rolar_dados") and (cl.acao == "qualquer" or cl.acao == tipo_acao) then
                            local pr = type(cl.prerequisitos) == "table" and cl.prerequisitos or {}
                            if pr.lado_ativo == nil or lados[tid] == pr.lado_ativo then
                                local pendentes = {}
                                for _, d in ipairs(dados) do
                                    if d.ativo then
                                        local ja = false
                                        for _, a in ipairs(d.adjustments) do
                                            if a.fonte == cl.id and a.geracao == d.generation then ja = true; break end
                                        end
                                        if not ja then pendentes[#pendentes+1] = d.dieId end
                                    end
                                end
                                if #pendentes > 0 then
                                    obrigatorios_pendentes[#obrigatorios_pendentes+1] = {
                                        id=cl.id,
                                        tts=tid,
                                        papel=cl.papel,
                                        efeito_tipo=cl.efeito_tipo,
                                        valor=cl.valor or 1,
                                        quantidade=cl.quantidade_simbolica,
                                        dieIds_pendentes=pendentes,
                                    }
                                end
                            end
                        end
                    end
                end
            end
        end
        table.sort(obrigatorios_pendentes, function(a, b) return tostring(a.id) < tostring(b.id) end)

        return {
            owned=owned,
            rec=rec,
            conds=conds,
            tipo_acao=tipo_acao,
            limiar=limiar,
            seis_duplo=seis_duplo,
            dados=dados,
            dados_rolados=dados_ativos,
            faces_naturais=faces_naturais,
            faces_efetivas=faces_efetivas,
            contribuicoes=contribuicoes,
            sucessos_extras=sucessos_extras,
            sucessos=sucessos,
            passou=passou,
            tem_dado_falha=tem_dado_falha,
            dado_menor_que_6=dado_menor_que_6,
            rolou_um=rolou_um,
            obrigatorios_pendentes=obrigatorios_pendentes,
            alertas_regra=alertas_regra,
            res_set=res_set,
        }
    end

    local function manipMotivoRecusa(motivos)
        if type(motivos) ~= "table" then return "invalid_target" end
        if manipContem(motivos, "mandatory_pending") then return "mandatory_pending" end
        if manipContem(motivos, "alvos_elegiveis_insuficientes") then return "unsupported_rule" end
        if manipContem(motivos, "limite_atingido") then return "already_used" end
        if manipContem(motivos, "custo_insuficiente:maos") then return "hands_exceeded" end
        for _, m in ipairs(motivos) do
            if type(m) == "string" and m:sub(1, 19) == "custo_insuficiente:" then return "cost_unavailable" end
        end
        if manipContem(motivos, "janela_incompativel") then return "invalid_window" end
        if manipContem(motivos, "prerequisito:dado_menor_que_6") or manipContem(motivos, "carta_ausente") then return "invalid_target" end
        return "invalid_target"
    end

    local function manipParseAlvo(item)
        if type(item) == "string" then return item, nil end
        if type(item) == "table" and type(item.dieId) == "string" then
            local g = type(item.generation) == "number" and math.floor(item.generation) or nil
            return item.dieId, g
        end
        return nil, nil
    end

    local function manipSnapshotResumo(ev)
        local out = {
            limiar=ev.limiar,
            dados_rolados=ev.dados_rolados,
            dados=copia(ev.dados),
            faces_naturais=copia(ev.faces_naturais),
            faces_efetivas=copia(ev.faces_efetivas),
            contribuicoes=copia(ev.contribuicoes),
            sucessos_extras=ev.sucessos_extras,
            sucessos=ev.sucessos,
            passou=ev.passou and true or false,
            tem_dado_falha=ev.tem_dado_falha and true or false,
            dado_menor_que_6=ev.dado_menor_que_6 and true or false,
            rolou_um=ev.rolou_um and true or false,
            obrigatorios_pendentes=copia(ev.obrigatorios_pendentes),
        }
        if #ev.alertas_regra > 0 then out.alertas_regra = copia(ev.alertas_regra) end
        return out
    end

    function M.resolver_pos_teste(estado_inv, resultado_teste)
        if type(estado_inv) ~= "table" or type(resultado_teste) ~= "table" then
            return nil, "Informe estado_inv e resultado_teste"
        end
        local manip_ver = tonumber(base.orq_projecao_manipulacao_versao or (base.orquestrador_resumo and base.orquestrador_resumo.projecao_manipulacao_versao) or 0) or 0
        local tem_faces = type(resultado_teste.faces) == "table" or type(resultado_teste.dados) == "table"

        if manip_ver >= 1 and tem_faces then
            local ev = manipAvaliarFacesEstado(estado_inv, resultado_teste)
            local opcoes_rerrolagem = {}
            if ev.tem_dado_falha and #ev.rec.concentracoes > 0 then
                opcoes_rerrolagem[#opcoes_rerrolagem+1] = {
                    tipo="foco",
                    custo_extra_fatigado=ev.conds.fatigado,
                    ops={{op="descartar_concentracao", quantidade=1}, {op="rerrolar_dado", quantidade=1}},
                    eventos_em_cadeia={"gastar_concentracao", "rerrolar_dado"},
                }
            end
            if ev.tem_dado_falha and ev.rec.pistas > 0 then
                opcoes_rerrolagem[#opcoes_rerrolagem+1] = {
                    tipo="pista",
                    ops={{op="alterar_pista", acao="gastar", quantidade=1}, {op="rerrolar_dado", quantidade=1}},
                    eventos_em_cadeia={"rerrolar_dado"},
                }
            end

            local base_ev = {
                dados_rolados=ev.dados_rolados,
                sucessos=ev.sucessos,
                falhou=(not ev.passou),
                passou=ev.passou,
                proficiencia=resultado_teste.proficiencia,
                tipo_acao=(ev.tipo_acao ~= "" and ev.tipo_acao or resultado_teste.tipo_acao),
                faces=ev.faces_efetivas,
                limiar=ev.limiar,
                tem_dado_falha=ev.tem_dado_falha,
                dado_menor_que_6=ev.dado_menor_que_6,
                rolou_um=ev.rolou_um,
                dieIds=type(resultado_teste.dieIds) == "table" and copia(resultado_teste.dieIds) or {},
            }

            local jans_pos = (not ev.passou) and {"apos_rolar_dados", "ao_falhar_teste"} or {"apos_rolar_dados"}
            local hab_seen = {}
            local habilidades_pos_rolagem = {}
            local destaques_raw = {}
            for _, jt in ipairs(jans_pos) do
                local ev_j = copia(base_ev)
                ev_j.tipo = jt
                local d = M.despachar_evento({investigadores={estado_inv}}, ev_j)
                if d then
                    for _, h in ipairs(d.habilidades_disponiveis or {}) do
                        if not hab_seen[h.id] then
                            hab_seen[h.id] = true
                            habilidades_pos_rolagem[#habilidades_pos_rolagem+1] = h
                            destaques_raw[#destaques_raw+1] = h.tts
                        end
                    end
                end
            end
            table.sort(habilidades_pos_rolagem, function(a, b)
                if a.tts ~= b.tts then return a.tts < b.tts end
                return tostring(a.id) < tostring(b.id)
            end)

            local confirmacao_bloqueada = (#ev.obrigatorios_pendentes > 0) and true or false
            local reacoes_condicoes_confirmacao = {}
            local operacoes_confirmacao = {}
            local reacoes_confirmacao = {}
            if not confirmacao_bloqueada then
                local ev_fim = copia(base_ev)
                ev_fim.tipo = (not ev.passou) and "apos_falhar_teste" or "apos_passar_teste"
                local disp_fim = M.despachar_evento({investigadores={estado_inv}}, ev_fim)
                if disp_fim then
                    reacoes_condicoes_confirmacao = disp_fim.reacoes_condicoes or {}
                    operacoes_confirmacao = disp_fim.operacoes_automaticas or {}
                    for _, h in ipairs(disp_fim.habilidades_disponiveis or {}) do
                        reacoes_confirmacao[#reacoes_confirmacao+1] = h
                    end
                    table.sort(reacoes_confirmacao, function(a, b)
                        if a.tts ~= b.tts then return a.tts < b.tts end
                        return tostring(a.id) < tostring(b.id)
                    end)
                end
            end

            local out = {
                projecao_manipulacao_versao=manip_ver,
                limiar=ev.limiar,
                dados_rolados=ev.dados_rolados,
                dados=ev.dados,
                faces_naturais=ev.faces_naturais,
                faces_efetivas=ev.faces_efetivas,
                contribuicoes=ev.contribuicoes,
                sucessos_extras=ev.sucessos_extras,
                sucessos=ev.sucessos,
                passou=ev.passou and true or false,
                tem_dado_falha=ev.tem_dado_falha and true or false,
                dado_menor_que_6=ev.dado_menor_que_6 and true or false,
                rolou_um=ev.rolou_um and true or false,
                obrigatorios_pendentes=ev.obrigatorios_pendentes,
                confirmacao_bloqueada=confirmacao_bloqueada,
                opcoes_rerrolagem=opcoes_rerrolagem,
                habilidades_pos_rolagem=habilidades_pos_rolagem,
                reacoes_confirmacao=reacoes_confirmacao,
                reacoes_condicoes_confirmacao=reacoes_condicoes_confirmacao,
                operacoes_confirmacao=operacoes_confirmacao,
                destaques_cartas=orqSortUniqueNums(destaques_raw),
            }
            if confirmacao_bloqueada then out.recusa_confirmacao = "mandatory_pending" end
            if #ev.alertas_regra > 0 then out.alertas_regra = ev.alertas_regra end
            return out
        end

        local dados = tonumber(resultado_teste.dados_rolados) or 0
        local suc = tonumber(resultado_teste.sucessos) or 0
        local falhou = (suc == 0)
        local tem_falha = (dados > suc)
        local rec = type(estado_inv.recursos) == "table" and estado_inv.recursos or {}
        local conc = type(rec.concentracoes) == "table" and rec.concentracoes or {}
        local pistas = tonumber(rec.pistas) or 0
        local tem_fatigado = false
        for _, c in ipairs(estado_inv.condicoes_ativas or {}) do
            if type(c) == "table" and c.tts == 103200 and c.lado == "Back" then tem_fatigado = true end
        end

        local opcoes_rerrolagem = {}
        if tem_falha and #conc > 0 then
            opcoes_rerrolagem[#opcoes_rerrolagem+1] = {
                tipo="foco",
                custo_extra_fatigado=tem_fatigado,
                ops={{op="descartar_concentracao", quantidade=1}, {op="rerrolar_dado", quantidade=1}},
                eventos_em_cadeia={"gastar_concentracao", "rerrolar_dado"},
            }
        end
        if tem_falha and pistas > 0 then
            opcoes_rerrolagem[#opcoes_rerrolagem+1] = {
                tipo="pista",
                ops={{op="alterar_pista", acao="gastar", quantidade=1}, {op="rerrolar_dado", quantidade=1}},
                eventos_em_cadeia={"rerrolar_dado"},
            }
        end

        local ev_pos = falhou and "ao_falhar_teste" or "apos_rolar_dados"
        local disp_pos = M.despachar_evento({investigadores={estado_inv}}, {
            tipo=ev_pos,
            dados_rolados=dados,
            sucessos=suc,
            falhou=falhou,
            proficiencia=resultado_teste.proficiencia,
            tipo_acao=resultado_teste.tipo_acao,
            tem_dado_falha=tem_falha,
        })
        local ev_fim = falhou and "apos_falhar_teste" or "apos_passar_teste"
        local disp_fim = M.despachar_evento({investigadores={estado_inv}}, {
            tipo=ev_fim,
            dados_rolados=dados,
            sucessos=suc,
            falhou=falhou,
            passou=(not falhou),
        })

        return {
            dados_rolados=dados,
            sucessos=suc,
            passou=(not falhou) and true or false,
            tem_dado_falha=tem_falha and true or false,
            opcoes_rerrolagem=opcoes_rerrolagem,
            habilidades_pos_rolagem=disp_pos and disp_pos.habilidades_disponiveis or {},
            reacoes_condicoes_confirmacao=disp_fim and disp_fim.reacoes_condicoes or {},
            operacoes_confirmacao=disp_fim and disp_fim.operacoes_automaticas or {},
            destaques_cartas=disp_pos and disp_pos.destaques_cartas or {},
        }
    end

    function M.aplicar_manipulacao_teste(estado_inv, estado_teste, acao)
        if type(estado_inv) ~= "table" or type(estado_teste) ~= "table" or type(acao) ~= "table" then
            return nil, "Informe estado_inv, estado_teste e acao"
        end
        local antes_eval = manipAvaliarFacesEstado(estado_inv, estado_teste)
        local antes_snap = manipSnapshotResumo(antes_eval)
        local tipo = tostring(acao.tipo or "")
        local est_norm = type(estado_inv.estado) == "table" and estado_inv.estado or {}

        local function fail(recusa, motivos, extra)
            local r = {
                ok=false,
                acao=tipo,
                recusa=recusa,
                motivos=type(motivos) == "table" and motivos or {recusa},
                inalterado=true,
                sorteios_extras=0,
                pistas_gastas=0,
                concentracoes_gastas=0,
                usos_registrados={},
                eventos_emitidos={},
                antes=antes_snap,
                depois=copia(antes_snap),
            }
            if type(extra) == "table" then
                for k, v in pairs(extra) do r[k] = v end
            end
            return r
        end

        local function compilarComReserva(hid, janela)
            local h_spec = (base.habilidades_lista or {})[hid]
            local maos_carta = 0
            if h_spec then
                for _, c in ipairs(h_spec.custos or {}) do
                    if c.tipo == "maos" then maos_carta = maos_carta + (tonumber(c.quantidade) or 0) end
                end
            end
            local rec_ctx = copia(antes_eval.rec)
            if h_spec and antes_eval.res_set[h_spec.tts] and maos_carta > 0 then
                rec_ctx.maos_usadas = math.max(0, rec_ctx.maos_usadas - maos_carta)
            end
            return M.compilar_habilidade(hid, {
                investigador=estado_inv.investigador,
                cartas=copia(estado_inv.cartas or {}),
                recursos=rec_ctx,
                estado=copia(est_norm),
                usos=copia(estado_inv.usos or {}),
                evento={
                    janela=janela,
                    ator="proprio",
                    tipo_acao=(antes_eval.tipo_acao ~= "" and antes_eval.tipo_acao or estado_teste.tipo_acao),
                    proficiencia=estado_teste.proficiencia,
                    dados_rolados=antes_eval.dados_rolados,
                    sucessos=antes_eval.sucessos,
                    falhou=(not antes_eval.passou),
                    passou=antes_eval.passou,
                    faces=antes_eval.faces_efetivas,
                    limiar=antes_eval.limiar,
                    tem_dado_falha=antes_eval.tem_dado_falha,
                    dado_menor_que_6=antes_eval.dado_menor_que_6,
                    rolou_um=antes_eval.rolou_um,
                },
            })
        end

        local function acharHabilidadeCarta(carta_tts, janelas_alvo, tipos_ef)
            local nt = tonumber(carta_tts)
            if not nt then return nil end
            local c_spec = (base.habilidades_cartas or {})[tostring(math.floor(nt))]
            if not c_spec then return nil end
            for _, hid in ipairs(c_spec.habilidades or {}) do
                local h = (base.habilidades_lista or {})[hid]
                if h then
                    local jan_ok = false
                    for _, j in ipairs(h.janelas or {}) do
                        if manipContem(janelas_alvo, j) then jan_ok = true; break end
                    end
                    local ef_ok = (tipos_ef == nil)
                    if not ef_ok then
                        for _, e in ipairs(h.efeitos or {}) do
                            if manipContem(tipos_ef, e.tipo) then ef_ok = true; break end
                        end
                    end
                    if jan_ok and ef_ok then return hid end
                end
            end
            return nil
        end

        local by_die_id = {}
        for i, d in ipairs(antes_eval.dados) do by_die_id[d.dieId] = i end

        local function validarListaAlvos(raw_targets, exigir_menor_6)
            if type(raw_targets) ~= "table" or #raw_targets == 0 then
                return false, {"alvo_ausente"}, nil
            end
            local indices = {}
            local seen = {}
            for _, item in ipairs(raw_targets) do
                local die_id, generation = manipParseAlvo(item)
                if not die_id or not by_die_id[die_id] then return false, {"dado_inexistente"}, nil end
                if seen[die_id] then return false, {"dado_duplicado"}, nil end
                seen[die_id] = true
                local idx = by_die_id[die_id]
                local d = antes_eval.dados[idx]
                if not d.ativo then return false, {"dado_inativo"}, nil end
                if generation ~= nil and generation ~= d.generation then return false, {"geracao_incompativel"}, nil end
                if exigir_menor_6 and d.effectiveFace >= 6 then return false, {"dado_nao_menor_que_6"}, nil end
                indices[#indices+1] = idx
            end
            return true, nil, indices
        end

        if tipo == "confirmar" then
            if #antes_eval.obrigatorios_pendentes > 0 then
                return fail("mandatory_pending", {"mandatory_pending"}, {
                    obrigatorios_pendentes=copia(antes_eval.obrigatorios_pendentes),
                })
            end
            local ev_fim = (not antes_eval.passou) and "apos_falhar_teste" or "apos_passar_teste"
            local disp_fim = M.despachar_evento({investigadores={estado_inv}}, {
                tipo=ev_fim,
                dados_rolados=antes_eval.dados_rolados,
                sucessos=antes_eval.sucessos,
                falhou=(not antes_eval.passou),
                passou=antes_eval.passou,
                proficiencia=estado_teste.proficiencia,
                tipo_acao=(antes_eval.tipo_acao ~= "" and antes_eval.tipo_acao or estado_teste.tipo_acao),
                faces=antes_eval.faces_efetivas,
                limiar=antes_eval.limiar,
                tem_dado_falha=antes_eval.tem_dado_falha,
                dado_menor_que_6=antes_eval.dado_menor_que_6,
                rolou_um=antes_eval.rolou_um,
            })
            local reacoes_conf = {}
            if disp_fim then
                for _, h in ipairs(disp_fim.habilidades_disponiveis or {}) do reacoes_conf[#reacoes_conf+1] = h end
                table.sort(reacoes_conf, function(a, b)
                    if a.tts ~= b.tts then return a.tts < b.tts end
                    return tostring(a.id) < tostring(b.id)
                end)
            end
            return {
                ok=true,
                acao=tipo,
                inalterado=false,
                sorteios_extras=0,
                pistas_gastas=0,
                concentracoes_gastas=0,
                usos_registrados={},
                eventos_emitidos={"result_confirmed", "test_closed"},
                antes=antes_snap,
                depois=copia(antes_snap),
                confirmacao={
                    status="resolved",
                    passou=antes_eval.passou and true or false,
                    sucessos=antes_eval.sucessos,
                    contribuicoes=copia(antes_eval.contribuicoes),
                    sucessos_extras=antes_eval.sucessos_extras,
                    saldo_sucessos=antes_eval.sucessos,
                    reacoes_confirmacao=reacoes_conf,
                    reacoes_condicoes_confirmacao=disp_fim and (disp_fim.reacoes_condicoes or {}) or {},
                    operacoes_confirmacao=disp_fim and (disp_fim.operacoes_automaticas or {}) or {},
                },
            }
        end

        if tipo == "ativar" then
            local hid = type(acao.habilidade_id) == "string" and acao.habilidade_id
                or acharHabilidadeCarta(acao.carta_tts, {"apos_rolar_dados", "ao_falhar_teste"}, {"somar_dado", "mudar_dado", "adicionar_sucessos"})
            if not hid then return fail("invalid_target", {"habilidade_nao_encontrada"}) end
            local h_spec = (base.habilidades_lista or {})[hid]
            if not h_spec then return fail("invalid_target", {"habilidade_desconhecida"}) end

            local jan_esc = type(acao.janela) == "string" and acao.janela
                or (manipContem(h_spec.janelas, "apos_rolar_dados") and "apos_rolar_dados" or ((h_spec.janelas or {})[1] or "apos_rolar_dados"))
            local plan = compilarComReserva(hid, jan_esc)
            if not plan or not plan.ok then
                local mots = (plan and plan.motivos) or {"habilidade_indisponivel"}
                return fail(manipMotivoRecusa(mots), mots)
            end

            local ef_soma, ef_add_suc = nil, nil
            for _, e in ipairs(h_spec.efeitos or {}) do
                if e.tipo == "somar_dado" and ef_soma == nil then ef_soma = e end
                if e.tipo == "adicionar_sucessos" and ef_add_suc == nil then ef_add_suc = e end
            end
            if ef_add_suc and not ef_soma then
                local add_q = type(ef_add_suc.quantidade) == "number" and math.floor(ef_add_suc.quantidade) or 0
                if add_q <= 0 then return fail("unsupported_rule", {"quantidade_sucessos_simbolica"}) end
                local prox_est = copia(estado_teste)
                prox_est.dados = copia(antes_eval.dados)
                prox_est.sucessos_extras = antes_eval.sucessos_extras + add_q
                local dep_eval = manipAvaliarFacesEstado(estado_inv, prox_est)
                local usos_reg = {}
                if plan.registrar_uso and plan.registrar_uso.escopo ~= "nenhum" then usos_reg[1] = copia(plan.registrar_uso) end
                local evs = {"successes_added"}
                if #usos_reg > 0 then evs[#evs+1] = "usage_recorded" end
                return {
                    ok=true,
                    acao=tipo,
                    habilidade_id=hid,
                    inalterado=false,
                    sorteios_extras=0,
                    pistas_gastas=0,
                    concentracoes_gastas=0,
                    usos_registrados=usos_reg,
                    eventos_emitidos=evs,
                    antes=antes_snap,
                    depois=manipSnapshotResumo(dep_eval),
                }
            end
            if not ef_soma then return fail("unsupported_rule", {"efeito_nao_suportado_em_manipulacao"}) end

            local valor = math.floor(tonumber(ef_soma.valor) or 1)
            local qtd = ef_soma.quantidade
            local exigir_menor_6 = (type(h_spec.prerequisitos) == "table" and h_spec.prerequisitos.dado_menor_que_6 == true) and true or false
            local alvos_idx = {}

            if qtd == "todos" then
                for i, d in ipairs(antes_eval.dados) do
                    if d.ativo then
                        local ja = false
                        for _, a in ipairs(d.adjustments) do
                            if a.fonte == hid and a.geracao == d.generation then ja = true; break end
                        end
                        if not ja then alvos_idx[#alvos_idx+1] = i end
                    end
                end
                if #alvos_idx == 0 then
                    return fail("already_used", {"ja_aplicado_na_geracao_atual"})
                end
            else
                local raw_t = type(acao.dieIds) == "table" and acao.dieIds or (type(acao.targets) == "table" and acao.targets or {})
                local v_ok, v_mots, v_idx = validarListaAlvos(raw_t, exigir_menor_6)
                if not v_ok then return fail("invalid_target", v_mots) end
                alvos_idx = v_idx

                if type(qtd) == "number" then
                    if #alvos_idx ~= math.floor(qtd) then return fail("invalid_target", {"quantidade_alvos_incompativel"}) end
                elseif qtd == "igual_perdicao_espaco" then
                    local doom = math.floor(tonumber(est_norm.espaco_perdicao) or 0)
                    local elegiveis = 0
                    for _, d in ipairs(antes_eval.dados) do
                        if d.ativo and ((not exigir_menor_6) or d.effectiveFace < 6) then elegiveis = elegiveis + 1 end
                    end
                    if doom <= 0 then return fail("cost_unavailable", {"espaco_sem_perdicao"}) end
                    if elegiveis < doom then
                        return fail("unsupported_rule", {"alvos_elegiveis_insuficientes"}, {decisao_assistida=true})
                    end
                    if #alvos_idx ~= doom then
                        return fail("invalid_target", {"quantidade_alvos_exata_exigida"})
                    end
                elseif qtd == "ate_perdicao_espaco" then
                    local doom = math.floor(tonumber(est_norm.espaco_perdicao) or 0)
                    if doom <= 0 or #alvos_idx > doom then return fail("invalid_target", {"quantidade_alvos_excede_perdicao"}) end
                elseif qtd == "ate_pistas_vizinhanca" then
                    local pistas_viz = math.floor(tonumber(est_norm.vizinhanca_pistas) or 0)
                    if pistas_viz <= 0 or #alvos_idx > pistas_viz then return fail("invalid_target", {"quantidade_alvos_excede_pistas"}) end
                else
                    return fail("unsupported_rule", {"politica_quantidade_desconhecida"})
                end
            end

            local novos_dados = copia(antes_eval.dados)
            for _, idx in ipairs(alvos_idx) do
                novos_dados[idx].adjustments[#novos_dados[idx].adjustments+1] = {
                    fonte=hid,
                    valor=valor,
                    geracao=novos_dados[idx].generation,
                }
            end
            local prox_est = copia(estado_teste)
            prox_est.dados = novos_dados
            local dep_eval = manipAvaliarFacesEstado(estado_inv, prox_est)
            local usos_reg = {}
            if plan.registrar_uso and plan.registrar_uso.escopo ~= "nenhum" then usos_reg[1] = copia(plan.registrar_uso) end
            local evs = {"face_changed"}
            if #usos_reg > 0 then evs[#evs+1] = "usage_recorded" end
            return {
                ok=true,
                acao=tipo,
                habilidade_id=hid,
                inalterado=false,
                sorteios_extras=0,
                pistas_gastas=0,
                concentracoes_gastas=0,
                usos_registrados=usos_reg,
                eventos_emitidos=evs,
                antes=antes_snap,
                depois=manipSnapshotResumo(dep_eval),
            }
        end

        if tipo == "substituir_rerrolagem" then
            if acao.evento_ja_substituido == true
                or (type(acao.substituicoes) == "table" and #acao.substituicoes > 1)
                or (type(acao.replaceWith) == "table" and #acao.replaceWith > 1) then
                return fail("unsupported_rule", {"conflito_substituicao"})
            end
            local origem = acao.origem_rerrolagem ~= nil and acao.origem_rerrolagem or acao.rerollSource
            local pistas_gastas = 0
            local conc_gastas = 0
            local usos_reg = {}

            if origem == "token.clue" or origem == "pista" then
                if not antes_eval.tem_dado_falha then return fail("invalid_target", {"sem_dado_falha_para_rerrolar"}) end
                if antes_eval.rec.pistas < 1 then return fail("cost_unavailable", {"custo_insuficiente:pista"}) end
                pistas_gastas = 1
            elseif origem == "token.focus" or origem == "foco" then
                if not antes_eval.tem_dado_falha then return fail("invalid_target", {"sem_dado_falha_para_rerrolar"}) end
                if #antes_eval.rec.concentracoes < 1 then return fail("cost_unavailable", {"custo_insuficiente:concentracao"}) end
                conc_gastas = 1
            elseif type(origem) == "number" then
                local src_hid = acharHabilidadeCarta(origem, {"apos_rolar_dados", "ao_falhar_teste"}, {"rerrolar_dados"})
                if not src_hid then return fail("invalid_target", {"origem_rerrolagem_invalida"}) end
                local src_plan = compilarComReserva(src_hid, "apos_rolar_dados")
                if not src_plan or not src_plan.ok then
                    local mots = (src_plan and src_plan.motivos) or {"origem_rerrolagem_indisponivel"}
                    return fail(manipMotivoRecusa(mots), mots)
                end
                if src_plan.registrar_uso and src_plan.registrar_uso.escopo ~= "nenhum" then
                    usos_reg[#usos_reg+1] = copia(src_plan.registrar_uso)
                end
            else
                return fail("invalid_target", {"origem_rerrolagem_ausente"})
            end

            local rep_card = acao.carta_tts ~= nil and acao.carta_tts or (acao.replaceWith ~= nil and acao.replaceWith or 708900)
            local rep_hid = type(acao.habilidade_id) == "string" and acao.habilidade_id
                or acharHabilidadeCarta(rep_card, {"ao_rerrolar_dado"}, {"somar_dado"})
            if not rep_hid then return fail("invalid_target", {"substituicao_nao_encontrada"}) end
            local rep_spec = (base.habilidades_lista or {})[rep_hid]
            local rep_plan = compilarComReserva(rep_hid, "ao_rerrolar_dado")
            if not rep_plan or not rep_plan.ok then
                local mots = (rep_plan and rep_plan.motivos) or {"substituicao_indisponivel"}
                return fail(manipMotivoRecusa(mots), mots)
            end

            local raw_t = type(acao.dieIds) == "table" and acao.dieIds or (type(acao.targets) == "table" and acao.targets or {})
            local v_ok, v_mots, v_idx = validarListaAlvos(raw_t, true)
            if not v_ok then return fail("invalid_target", v_mots) end
            if #v_idx ~= 1 then return fail("invalid_target", {"quantidade_alvos_incompativel"}) end

            local valor = 1
            if rep_spec then
                for _, e in ipairs(rep_spec.efeitos or {}) do
                    if e.tipo == "somar_dado" then valor = math.floor(tonumber(e.valor) or 1); break end
                end
            end
            local novos_dados = copia(antes_eval.dados)
            local idx = v_idx[1]
            novos_dados[idx].adjustments[#novos_dados[idx].adjustments+1] = {
                fonte=rep_hid,
                valor=valor,
                geracao=novos_dados[idx].generation,
            }
            if rep_plan.registrar_uso and rep_plan.registrar_uso.escopo ~= "nenhum" then
                usos_reg[#usos_reg+1] = copia(rep_plan.registrar_uso)
            end
            local prox_est = copia(estado_teste)
            prox_est.dados = novos_dados
            local dep_eval = manipAvaliarFacesEstado(estado_inv, prox_est)
            return {
                ok=true,
                acao=tipo,
                habilidade_id=rep_hid,
                origem_rerrolagem=origem,
                inalterado=false,
                sorteios_extras=0,
                pistas_gastas=pistas_gastas,
                concentracoes_gastas=conc_gastas,
                usos_registrados=usos_reg,
                eventos_emitidos={"reroll_proposed", "reroll_replaced", "face_changed", "usage_recorded"},
                antes=antes_snap,
                depois=manipSnapshotResumo(dep_eval),
            }
        end

        if tipo == "rerrolar" then
            local origem = acao.origem_rerrolagem ~= nil and acao.origem_rerrolagem or (acao.rerollSource ~= nil and acao.rerollSource or "token.clue")
            local pistas_gastas = 0
            local conc_gastas = 0
            local usos_reg = {}
            if origem == "token.clue" or origem == "pista" then
                if not antes_eval.tem_dado_falha then return fail("invalid_target", {"sem_dado_falha_para_rerrolar"}) end
                if antes_eval.rec.pistas < 1 then return fail("cost_unavailable", {"custo_insuficiente:pista"}) end
                pistas_gastas = 1
            elseif origem == "token.focus" or origem == "foco" then
                if not antes_eval.tem_dado_falha then return fail("invalid_target", {"sem_dado_falha_para_rerrolar"}) end
                if #antes_eval.rec.concentracoes < 1 then return fail("cost_unavailable", {"custo_insuficiente:concentracao"}) end
                conc_gastas = 1
            elseif type(origem) == "number" then
                local src_hid = acharHabilidadeCarta(origem, {"apos_rolar_dados", "ao_falhar_teste"}, {"rerrolar_dados"})
                if not src_hid then return fail("invalid_target", {"origem_rerrolagem_invalida"}) end
                local src_plan = compilarComReserva(src_hid, "apos_rolar_dados")
                if not src_plan or not src_plan.ok then
                    local mots = (src_plan and src_plan.motivos) or {"origem_rerrolagem_indisponivel"}
                    return fail(manipMotivoRecusa(mots), mots)
                end
                if src_plan.registrar_uso and src_plan.registrar_uso.escopo ~= "nenhum" then
                    usos_reg[#usos_reg+1] = copia(src_plan.registrar_uso)
                end
            else
                return fail("invalid_target", {"origem_rerrolagem_ausente"})
            end

            local raw_t = type(acao.dieIds) == "table" and acao.dieIds or (type(acao.targets) == "table" and acao.targets or {})
            local novas_faces = type(acao.novas_faces) == "table" and acao.novas_faces or {}
            local v_ok, v_mots, v_idx = validarListaAlvos(raw_t, false)
            if not v_ok then return fail("invalid_target", v_mots) end
            if #novas_faces ~= #v_idx then return fail("invalid_target", {"novas_faces_invalidas"}) end
            for _, nf in ipairs(novas_faces) do
                if type(nf) ~= "number" or nf % 1 ~= 0 or nf < 1 or nf > 6 then
                    return fail("invalid_target", {"novas_faces_invalidas"})
                end
            end

            local novos_dados = copia(antes_eval.dados)
            for k, idx in ipairs(v_idx) do
                local d = novos_dados[idx]
                local hist = type(d.historico) == "table" and d.historico or {}
                hist[#hist+1] = {
                    generation=d.generation,
                    rolledFace=d.rolledFace,
                    effectiveFace=d.effectiveFace,
                    adjustments=copia(d.adjustments),
                }
                d.historico = hist
                d.generation = d.generation + 1
                d.rolledFace = novas_faces[k]
                d.adjustments = {}
            end

            local prox_est = copia(estado_teste)
            prox_est.dados = novos_dados
            local dep_eval = manipAvaliarFacesEstado(estado_inv, prox_est)
            local disp_pos_rer = M.despachar_evento({investigadores={estado_inv}}, {
                tipo="apos_rerrolar_dado",
                dados_rolados=dep_eval.dados_rolados,
                sucessos=dep_eval.sucessos,
                falhou=(not dep_eval.passou),
                passou=dep_eval.passou,
                proficiencia=estado_teste.proficiencia,
                tipo_acao=(dep_eval.tipo_acao ~= "" and dep_eval.tipo_acao or estado_teste.tipo_acao),
                faces=dep_eval.faces_efetivas,
                limiar=dep_eval.limiar,
                tem_dado_falha=dep_eval.tem_dado_falha,
                dado_menor_que_6=dep_eval.dado_menor_que_6,
                rolou_um=dep_eval.rolou_um,
            })
            local reacoes_pos_rer = {}
            if disp_pos_rer then
                for _, h in ipairs(disp_pos_rer.habilidades_disponiveis or {}) do reacoes_pos_rer[#reacoes_pos_rer+1] = h end
                table.sort(reacoes_pos_rer, function(a, b)
                    if a.tts ~= b.tts then return a.tts < b.tts end
                    return tostring(a.id) < tostring(b.id)
                end)
            end
            local evs = {"reroll_proposed", "dice_rolled"}
            if #usos_reg > 0 then evs[#evs+1] = "usage_recorded" end
            return {
                ok=true,
                acao=tipo,
                origem_rerrolagem=origem,
                inalterado=false,
                sorteios_extras=#v_idx,
                pistas_gastas=pistas_gastas,
                concentracoes_gastas=conc_gastas,
                usos_registrados=usos_reg,
                eventos_emitidos=evs,
                antes=antes_snap,
                depois=manipSnapshotResumo(dep_eval),
                reacoes_pos_rerrolagem=reacoes_pos_rer,
            }
        end

        return fail("unsupported_rule", {"acao_manipulacao_desconhecida"})
    end
end)()

function M.processar_ficha_mito_completo(estado, ficha)
    local base_res, err = M.processar_ficha_mito(estado, ficha)
    if not base_res then return nil, err end
    local tipo = ficha.tipo
    local mc = base.orq_mapas_canonicos or {}
    local ops = {}
    local manchete_res = nil
    local acerto_res = nil

    if tipo == "perdicao" then
        ops[#ops+1] = {op="colocar_perdicao", origem="topo_eventos", quantidade=1}
    elseif tipo == "pista" then
        ops[#ops+1] = {op="fazer_aparecer_pista", origem="topo_eventos", quantidade=1}
    elseif tipo == "monstro" then
        ops[#ops+1] = {op="spawn_monstro", origem="topo_baralho_monstros", quantidade=1}
    elseif tipo == "explosao_portais" then
        ops[#ops+1] = {op="explosao_portais", quantidade=1}
    elseif tipo == "terror" then
        ops[#ops+1] = {op="espalhar_terror", origem="topo_eventos", quantidade=1}
    elseif tipo == "manchete" then
        if ficha.carta_tts ~= nil then
            manchete_res = M.avaliar_manchete(ficha.carta_tts, ficha.contexto_manchete or {})
            if manchete_res then
                for _, p in ipairs(manchete_res.passos or {}) do
                    ops[#ops+1] = v11TraduzirPassoGenerico(p, mc.passos_manchete, "manchete:" .. tostring(ficha.carta_tts))
                end
            end
        else
            ops[#ops+1] = {op="comprar_carta", baralho="Manchetes", quantidade=1}
        end
    elseif tipo == "acerto_contas" then
        if type(estado.mesa_acerto) == "table" then
            acerto_res = M.acerto(estado.cenario, estado.mesa_acerto)
            if acerto_res then
                for _, p in ipairs(acerto_res) do
                    ops[#ops+1] = v11TraduzirPassoGenerico(p, mc.passos_encontro, "acerto_cenario")
                end
            end
        end
        local disp_ac = M.despachar_evento(estado, {tipo="acerto_de_contas"})
        if disp_ac then
            for _, o in ipairs(disp_ac.operacoes_automaticas or {}) do ops[#ops+1] = o end
        end
    end

    local out = {
        cenario=base_res.cenario,
        tipo=tipo,
        operacoes_canonicas=ops,
        avisos_gatilhos=base_res.avisos_gatilhos,
        destaques_cartas=base_res.destaques_cartas,
    }
    if manchete_res ~= nil then out.manchete = manchete_res end
    if acerto_res ~= nil then out.acerto_cenario = acerto_res end
    return out
end

function M.resolver_encontro_canonico(estado_jogador, contexto_mapa)
    local plan, err = M.planejar_encontro_jogador(estado_jogador, contexto_mapa)
    if not plan then return nil, err end
    if plan.estagio ~= "resolvido" then
        return {
            estagio=plan.estagio,
            deteccao=plan.deteccao,
            encontro=plan.encontro,
            operacoes_canonicas={},
            eventos_em_cadeia={},
            avisos_gatilhos=plan.avisos_gatilhos,
            destaques_cartas=plan.destaques_cartas,
        }
    end
    local menc = (base.orq_mapas_canonicos or {}).passos_encontro or {}
    local ops = {}
    for _, p in ipairs((plan.encontro and plan.encontro.passos) or {}) do
        ops[#ops+1] = v11TraduzirPassoGenerico(p, menc, "encontro")
    end
    for _, p in ipairs((plan.encontro and plan.encontro.sempre_depois) or {}) do
        ops[#ops+1] = v11TraduzirPassoGenerico(p, menc, "encontro_sempre_depois")
    end
    return {
        estagio=plan.estagio,
        deteccao=plan.deteccao,
        encontro=plan.encontro,
        operacoes_canonicas=ops,
        eventos_em_cadeia=v11EventosDeOps(ops),
        avisos_gatilhos=plan.avisos_gatilhos,
        destaques_cartas=plan.destaques_cartas,
    }
end

function M.resumo_cobertura_total()
    local mc = base.orq_mapas_canonicos or {}
    local function contar(t)
        local n = 0
        for _ in pairs(t or {}) do n = n + 1 end
        return n
    end
    local r_orq = base.orquestrador_resumo or {}
    return {
        versao=base.versao,
        cenarios=r_orq.total_cenarios or 0,
        codice_cartas=r_orq.total_codice_por_tts or 0,
        codice_lados=r_orq.total_codice_lados or 0,
        operacoes_canonicas=r_orq.total_operacoes_canonicas or contar(base.orq_catalogo_operacoes),
        janelas_conectadas=r_orq.total_janelas_conectadas or 0,
        habilidades=(base.habilidades_resumo or {}).total_habilidades or 0,
        efeitos_mapeados=contar(mc.efeitos_habilidade),
        custos_mapeados=contar(mc.custos_habilidade),
        passos_codice_lua_mapeados=contar(mc.passos_codice_lua),
        passos_condicao_mapeados=contar(mc.passos_condicao),
        passos_manchete_mapeados=contar(mc.passos_manchete),
        passos_encontro_mapeados=contar(mc.passos_encontro),
        espreitadores_mapeados=contar(mc.espreitador_efeitos),
        passos_monstro_mapeados=contar(mc.passos_monstro),
        monstros=(base.mundo_resumo or {}).total_monstros or 0,
        condicoes=(base.mundo_resumo or {}).total_condicoes or 0,
        manchetes=(base.mundo_resumo or {}).total_manchetes or 0,
        encontros_cartas=(base.encontros_resumo or {}).total_cartas or 0,
    }
end
