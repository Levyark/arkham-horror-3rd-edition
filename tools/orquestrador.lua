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

function M.calcular_teste(estado, req)
    if type(estado) ~= "table" or type(req) ~= "table" then
        return nil, "Informe estado e requisição de teste"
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

function M.resolver_pos_teste(estado_inv, resultado_teste)
    if type(estado_inv) ~= "table" or type(resultado_teste) ~= "table" then
        return nil, "Informe estado_inv e resultado_teste"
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
        if type(c) == "table" and c.tts == 103200 and c.lado == "Face" then tem_fatigado = true end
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
