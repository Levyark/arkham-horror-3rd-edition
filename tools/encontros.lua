-- Motor universal anti-spoiler do Bloco 2 (696 cartas / 2.088 seções).
-- Respeita a Regra 443.10: `abrir_encontro` NUNCA expõe desfechos de testes/escolhas;
-- `resolver_encontro` revela apenas o ramo disparado após confirmação;
-- `encontro_bot` entrega a estrutura completa apenas para IA/servidor.

local ENC_UTF8_LOWER = {
    ["Á"]="á", ["À"]="à", ["Â"]="â", ["Ã"]="ã", ["Ä"]="ä",
    ["É"]="é", ["È"]="è", ["Ê"]="ê", ["Ë"]="ë",
    ["Í"]="í", ["Ì"]="ì", ["Î"]="î", ["Ï"]="ï",
    ["Ó"]="ó", ["Ò"]="ò", ["Ô"]="ô", ["Õ"]="õ", ["Ö"]="ö",
    ["Ú"]="ú", ["Ù"]="ù", ["Û"]="û", ["Ü"]="ü",
    ["Ç"]="ç",
}

local function encLower(s)
    local out = s:gsub("^%s+", ""):gsub("%s+$", ""):lower()
    for up, lo in pairs(ENC_UTF8_LOWER) do
        out = out:gsub(up, lo)
    end
    return out
end

local ENC_RUAS = {
    residencial="Residencial",
    ["com ponte"]="Ponte",
    ponte="Ponte",
    arborizada="Arborizada",
}

local function encNormalizarRua(espaco)
    local lo = encLower(espaco)
    local tipo = lo:match("^rua (.-) %d+$") or lo:match("^rua (.+)$")
    if tipo and ENC_RUAS[tipo] then
        return ENC_RUAS[tipo]
    end
    if ENC_RUAS[lo] then
        return ENC_RUAS[lo]
    end
    return espaco:gsub("^%s+", ""):gsub("%s+$", "")
end

local function encBuscarMapa(espaco)
    if type(espaco) ~= "string" then return nil end
    local norm = encNormalizarRua(espaco)
    local alvo = encLower(norm)
    local mapa = base.encontros_mapa
    for _, grupo in ipairs({mapa.espacos_vizinhanca, mapa.espacos_misterio, mapa.ruas, mapa.rotas_viagem, mapa.umbrais}) do
        for chave, info in pairs(grupo) do
            if encLower(chave) == alvo then
                return chave, info
            end
        end
    end
    return nil
end

local function encIsIntNonNeg(v)
    return type(v) == "number" and v >= 0 and v % 1 == 0
end

local function encEscalarPassos(passos, sucessos)
    local out = {}
    for _, st in ipairs(passos or {}) do
        local c = copia(st)
        if c.por_sucesso then
            if sucessos <= 0 then
                c = nil
            else
                c.quantidade = (c.quantidade or 1) * sucessos
                c.por_sucesso = nil
            end
        end
        if c ~= nil then
            out[#out+1] = c
        end
    end
    return out
end

local function encSelecionarSecao(carta, ctx)
    local modo = carta.modo
    if modo == "espaço" then
        if type(ctx.espaco) ~= "string" then
            return nil, "Espaço incorreto"
        end
        local norm = encNormalizarRua(ctx.espaco)
        local alvo = encLower(norm)
        for _, sec in ipairs(carta.secoes) do
            if encLower(sec.rotulo) == alvo then
                return sec
            end
        end
        return nil, "Espaço incorreto"
    end
    if modo == "escolha" then
        if type(ctx.espaco) ~= "string" then
            return nil, "Espaço incorreto"
        end
        if encLower(ctx.espaco) ~= encLower(carta.secoes[1].rotulo) then
            return nil, "Espaço incorreto"
        end
        if ctx.escolha == nil then
            return carta.secoes[1]
        end
        if type(ctx.escolha) == "number" and (ctx.escolha == 2 or ctx.escolha == 3) then
            return carta.secoes[ctx.escolha]
        end
        return nil, "Opção de escolha inválida"
    end
    local q = ctx.quantidade
    if not encIsIntNonNeg(q) then
        return nil, "Informe a quantidade de " .. modo
    end
    for _, sec in ipairs(carta.secoes) do
        if q >= sec.minimo and (not sec.maximo or q <= sec.maximo) then
            return sec
        end
    end
    return nil, "Quantidade fora das faixas impressas"
end

local function encResultadoTeste(ctx)
    local passou = nil
    local sucessos = nil
    if ctx.sucessos ~= nil then
        if not encIsIntNonNeg(ctx.sucessos) then
            return nil, nil, "Quantidade de sucessos inválida"
        end
        sucessos = ctx.sucessos
    end
    if ctx.passou ~= nil then
        if type(ctx.passou) ~= "boolean" then
            return nil, nil, "Campo passou deve ser booleano"
        end
        passou = ctx.passou
    elseif sucessos ~= nil then
        passou = (sucessos >= 1) and true or false
    end
    if passou == nil then
        return nil, nil, "Informe o resultado do teste (passou ou sucessos)"
    end
    return passou, sucessos, nil
end

function M.encontros_resumo()
    return copia(base.encontros_resumo)
end

function M.detectar_baralho(espaco, contexto)
    local ctx = type(contexto) == "table" and contexto or {}
    local chave, info = encBuscarMapa(espaco)
    if not info then
        return nil, "Espaço desconhecido"
    end
    local res = {
        espaco=chave,
        tipo_espaco=info.tipo_espaco,
    }
    if ctx.engajado_monstro == true then
        res.pode_ter_encontro = false
        res.bloqueio = "engajado_a_monstro"
        return res
    end
    res.pode_ter_encontro = true
    local eh_local = (info.tipo_espaco == "vizinhanca" or info.tipo_espaco == "misterio")
    if eh_local and (ctx.cartas_terror_anexadas or 0) > 0 and not ctx.ja_resolveu_terror_rodada then
        res.encontro_obrigatorio_antes = {
            baralho="terror",
            modo="terror na vizinhança",
            quantidade=ctx.terrores_na_vizinhanca or 0,
            maximo_por_rodada=1,
        }
    end
    if eh_local and ctx.tem_anomalia == true then
        res.baralho_principal = {
            baralho="anomalia",
            modo="perdição no espaço",
            quantidade=ctx.perdicao_no_espaco or 0,
        }
    else
        res.baralho_principal = {
            baralho=info.baralho,
            modo=info.modo,
            rotulo=info.rotulo,
            pode_ser_evento=(eh_local and (ctx.pistas_na_vizinhanca or 0) > 0) and true or false,
        }
    end
    if type(ctx.habilidades_encontro) == "table" and #ctx.habilidades_encontro > 0 then
        local alts = {}
        for i, h in ipairs(ctx.habilidades_encontro) do
            alts[i] = copia(h)
        end
        res.habilidades_alternativas = alts
    end
    return res
end

function M.abrir_encontro(tts, contexto)
    local carta = base.encontros_cartas[tostring(tonumber(tts))]
    if not carta then
        return nil, "Carta de encontro desconhecida"
    end
    local ctx = type(contexto) == "table" and contexto or {}
    local sec, err = encSelecionarSecao(carta, ctx)
    if not sec then
        return nil, err
    end
    local inter = sec.abertura.interacao
    local avisos = {}
    if sec.menciona_sanford then
        avisos[#avisos+1] = "sanford_presente"
    end
    if sec.abertura.desfecho_oculto then
        avisos[#avisos+1] = "desfecho_oculto"
    end

    if inter.tipo == "escolha_interna" and ctx.opcao ~= nil then
        local op_info = nil
        for _, op in ipairs(inter.opcoes or {}) do
            if op.id == ctx.opcao then op_info = op; break end
        end
        if not op_info then
            return nil, "Opção interna inválida"
        end
        local op_desc = sec.desfechos.opcoes and sec.desfechos.opcoes[ctx.opcao]
        local out = {
            tts=carta.tts,
            tipo=carta.tipo,
            titulo=carta.titulo,
            deck=carta.deck,
            modo=carta.modo,
            indice=sec.indice,
            rotulo=sec.rotulo,
            opcao=ctx.opcao,
            desfecho_oculto=true,
            passos_iniciais={},
            retorno_carta=carta.retorno_carta,
            avisos=avisos,
        }
        if sec.menciona_sanford then out.menciona_sanford = true end
        if op_desc and op_desc.teste then
            out.estagio = "aguardando_teste"
            out.interacao = {
                tipo="teste",
                habilidade=op_desc.teste.habilidade,
                modificador=op_desc.teste.modificador or 0,
            }
        else
            out.estagio = "pronto_para_confirmar"
            out.interacao = {
                tipo="confirmar_opcao",
                opcao=ctx.opcao,
                rotulo=op_info.rotulo,
            }
        end
        return out
    end

    local estagio = "aguardando_decisao"
    if inter.tipo == "nenhuma" then
        estagio = "imediato"
    elseif inter.tipo == "escolha_opcoes" or inter.tipo == "escolha_interna" then
        estagio = "aguardando_escolha"
    elseif inter.tipo == "teste" then
        estagio = "aguardando_teste"
    end

    local out = {
        tts=carta.tts,
        tipo=carta.tipo,
        titulo=carta.titulo,
        deck=carta.deck,
        modo=carta.modo,
        indice=sec.indice,
        rotulo=sec.rotulo,
        estagio=estagio,
        desfecho_oculto=(sec.abertura.desfecho_oculto) and true or false,
        passos_iniciais=copia(sec.abertura.passos_iniciais),
        interacao=copia(inter),
        retorno_carta=carta.retorno_carta,
        avisos=avisos,
    }
    if sec.menciona_sanford then
        out.menciona_sanford = true
    end
    return out
end

function M.resolver_encontro(tts, contexto)
    local carta = base.encontros_cartas[tostring(tonumber(tts))]
    if not carta then
        return nil, "Carta de encontro desconhecida"
    end
    local ctx = type(contexto) == "table" and contexto or {}
    if carta.modo == "escolha" and ctx.escolha == nil then
        return nil, "Informe a opção escolhida (escolha: 2 ou 3)"
    end
    local sec, err = encSelecionarSecao(carta, ctx)
    if not sec then
        return nil, err
    end
    local inter = sec.abertura.interacao
    local desf = sec.desfechos
    local sempre = copia(desf.sempre_depois or {})
    local out = {
        tts=carta.tts,
        indice=sec.indice,
        rotulo=sec.rotulo,
        modo=carta.modo,
        concluido=true,
        sempre_depois=sempre,
        retorno_carta=carta.retorno_carta,
    }
    if sec.menciona_sanford then
        out.menciona_sanford = true
    end

    if inter.tipo == "nenhuma" then
        out.ramo = "imediato"
        out.passos = copia(desf.imediato or sec.abertura.passos_iniciais)
        return out
    end

    if inter.tipo == "teste" then
        local passou, sucessos, terr = encResultadoTeste(ctx)
        if terr then return nil, terr end
        out.passou = passou
        if sucessos ~= nil then out.sucessos = sucessos end
        if passou then
            out.ramo = "sucesso"
            local base_passos = desf.sucesso or {}
            if inter.por_sucesso and sucessos ~= nil then
                out.passos = encEscalarPassos(base_passos, sucessos)
            else
                out.passos = copia(base_passos)
            end
        else
            out.ramo = "falha"
            out.passos = copia(desf.falha or {})
        end
        return out
    end

    if inter.tipo == "custo_opcional" then
        if type(ctx.pagou) ~= "boolean" then
            return nil, "Informe se pagou o custo (pagou: true ou false)"
        end
        out.pagou = ctx.pagou
        if ctx.pagou then
            out.ramo = "pagou"
            out.passos = copia(desf.se_pagar or {})
        else
            out.ramo = "recusou"
            out.passos = copia(desf.se_recusar or {})
        end
        return out
    end

    if inter.tipo == "alternativa_teste_ou_custo" then
        local modo_res = ctx.modo_resolucao
        if modo_res == nil then
            if ctx.pagou == true then
                modo_res = "custo"
            elseif ctx.passou ~= nil or ctx.sucessos ~= nil then
                modo_res = "teste"
            else
                return nil, "Informe modo_resolucao ('custo' ou 'teste')"
            end
        end
        if modo_res == "custo" then
            out.ramo = "custo"
            out.pagou = true
            out.passos = copia(desf.se_pagar or {})
            return out
        elseif modo_res == "teste" then
            local passou, sucessos, terr = encResultadoTeste(ctx)
            if terr then return nil, terr end
            out.passou = passou
            if sucessos ~= nil then out.sucessos = sucessos end
            if passou then
                out.ramo = "teste_sucesso"
                out.passos = copia(desf.sucesso or {})
            else
                out.ramo = "teste_falha"
                out.passos = copia(desf.falha or {})
            end
            return out
        end
        return nil, "modo_resolucao inválido"
    end

    if inter.tipo == "escolha_interna" then
        if type(ctx.opcao) ~= "string" then
            return nil, "Informe a opção interna escolhida (opcao)"
        end
        local op_desc = desf.opcoes and desf.opcoes[ctx.opcao]
        if not op_desc then
            return nil, "Opção interna inválida"
        end
        out.opcao = ctx.opcao
        if op_desc.teste then
            local passou, sucessos, terr = encResultadoTeste(ctx)
            if terr then return nil, terr end
            out.passou = passou
            if sucessos ~= nil then out.sucessos = sucessos end
            if passou then
                out.ramo = "opcao_" .. ctx.opcao .. "_sucesso"
                out.passos = copia(op_desc.sucesso or {})
            else
                out.ramo = "opcao_" .. ctx.opcao .. "_falha"
                out.passos = copia(op_desc.falha or {})
            end
        else
            out.ramo = "opcao_" .. ctx.opcao
            out.passos = copia(op_desc.passos or {})
        end
        return out
    end

    return nil, "Tipo de interação não resolvível"
end

function M.encontro_bot(tts, contexto)
    local carta = base.encontros_cartas[tostring(tonumber(tts))]
    if not carta then
        return nil, "Carta de encontro desconhecida"
    end
    local ctx = type(contexto) == "table" and contexto or nil
    if not ctx or (ctx.espaco == nil and ctx.quantidade == nil and ctx.indice == nil) then
        return copia(carta)
    end
    local sec, err = nil, nil
    if ctx.indice ~= nil then
        if type(ctx.indice) == "number" and ctx.indice % 1 == 0 and carta.secoes[ctx.indice] then
            sec = carta.secoes[ctx.indice]
        else
            return nil, "Índice de seção inválido"
        end
    else
        sec, err = encSelecionarSecao(carta, ctx)
        if not sec then return nil, err end
    end
    return {
        tts=carta.tts,
        tipo=carta.tipo,
        titulo=carta.titulo,
        deck=carta.deck,
        modo=carta.modo,
        retorno_carta=carta.retorno_carta,
        secao=copia(sec),
    }
end
