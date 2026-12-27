-- Cartas globais (#1, #2, #61) e Azathoth se Aproxima (#3 a #9).
local function avaliarGlobal(mesa)
    exigir(type(mesa)=="table","Informe o estado global")
    local r={reacoes={},acoes={}}
    local evento=mesa.evento
    if evento then
        exigir(type(evento)=="table" and type(evento.tipo)=="string","Evento global inválido")
        if evento.tipo=="surto" then
            local perd=quantidade(evento.perdicao_espaco)
            if perd>=4 then
                local p=novaReacao(r,1,"surto")
                p("remover_perdicao",{espaco=evento.espaco,quantidade=3})
                p("perdicao_outros_espacos_vizinhanca",{vizinhanca=evento.vizinhanca,exceto=evento.espaco,quantidade=1})
                p("perdicao_cenario",{quantidade=1})
            end
        elseif evento.tipo=="anomalia" then
            local max_sp=quantidade(evento.perdicao_espaco)
            local tot_nb=quantidade(evento.perdicao_vizinhanca)
            local ativa=evento.anomalia_ativa==true
            if ativa and tot_nb==0 then
                novaReacao(r,2,"limpeza")("remover_anomalia",{vizinhanca=evento.vizinhanca})
            elseif not ativa and (max_sp>=3 or tot_nb>=5) then
                novaReacao(r,2,"limiar")("colocar_anomalia",{vizinhanca=evento.vizinhanca})
            elseif ativa and quantidade(evento.nova_perdicao)>0 then
                novaReacao(r,2,"desvio")("perdicao_cenario",{quantidade=evento.nova_perdicao})
            end
        elseif evento.tipo=="terror" then
            local tot_nb=quantidade(evento.perdicao_vizinhanca)
            if tot_nb>=6 then
                local p=novaReacao(r,61,"limiar_terror")
                p("remover_perdicao_espaco",{vizinhanca=evento.vizinhanca})
                p("perdicao_cenario",{quantidade=1})
                if evento.baralho_vazio==true then
                    p("perdicao_cenario",{quantidade=1})
                else
                    p("espalhar_terror",{vizinhanca=evento.vizinhanca})
                end
            end
        end
    end
    if mesa.tem_terror==true then
        table.insert(r.acoes,{carta=61,tipo="conter_terror",habilidade="Influência",modificador=0,
            efeito="descartar_terror_por_sucesso"})
    end
    return r
end

local function avaliarAzathoth(mesa)
    exigir(type(mesa)=="table","Informe o estado de Azathoth")
    local ativas={}
    for _,n in ipairs(lista(mesa.codice,"cartas ativas")) do
        exigir(n==2 or (n>=3 and n<=9),"Carta alheia a Azathoth")
        exigir(not ativas[n],"Carta repetida")
        ativas[n]=true
    end
    local pistas,perdicao=quantidade(mesa.pistas),quantidade(mesa.perdicao)
    local pistas8=quantidade(mesa.pistas_8 or 0)
    local marcadores=quantidade(mesa.marcadores or 0)
    local barreira=(mesa.barreira_destruida==true or (ativas[6] and mesa.seis_verso==true)) and true or false
    local r={reacoes={},acoes={},barreira_destruida=barreira}
    if ativas[3] then
        if pistas>=3 and not ativas[4] then
            novaReacao(r,3,"pistas")("acrescentar",{numero=4})
        end
        if perdicao>=3 then
            local p=novaReacao(r,3,"perdicao")
            p("virar",{numero=3})
            p("aparecer_cultista_fundo",{alvo="rua_mais_proxima_lider"})
            p("acrescentar",{numero=5})
            p("arquivar",{numero=3})
        end
    end
    if ativas[4] then
        if mesa.lado_4=="face" then
            local p=novaReacao(r,4,"entrada")
            p("distribuir_marcadores",{cores={"azul","vermelho","branco","branco","branco"},
                espacos={"Gazeta de Arkham","Caverna Negra","Praça da Independência","Ilha Não Visitada","Lanchonete da Velma"}})
            p("virar",{numero=4})
        end
        if mesa.espaco_com_marcador==true then
            table.insert(r.acoes,{carta=4,tipo="revelar_marcador",
                branco="descartar",azul={acrescentar=6},
                vermelho={acrescentar=7,lado=barreira and "verso" or "frente"}})
        end
        if mesa.azul_revelado==true and mesa.vermelho_revelado==true then
            local p=novaReacao(r,4,"ambos_coloridos")
            p("remover_marcadores_restantes")
            p("arquivar",{numero=4})
        end
    end
    if ativas[5] then
        if pistas>=3 and marcadores==0 and not ativas[4] and not ativas[6] and not ativas[7] then
            novaReacao(r,5,"pistas")("acrescentar",{numero=4})
        end
        if perdicao>=7 then
            local p=novaReacao(r,5,"perdicao")
            p("acrescentar",{numero=8})
            p("acrescentar",{numero=9})
            p("arquivar",{numero=5})
        end
    end
    if ativas[6] then
        if mesa.evento=="entrada_6" then
            novaReacao(r,6,"entrada")("aparecer_cultistas_fundo",{quantidade=2,espaco="local_do_ritual"})
        end
        if not barreira and mesa.espaco=="ritual" and pistas>=5 then
            table.insert(r.acoes,{carta=6,tipo="interromper_ritual",pistas_da_ficha=5,
                efeito={{tipo="remover_marcador_azul"},{tipo="virar",numero=6}}})
        end
    end
    if ativas[7] then
        if mesa.evento=="entrada_7" and not barreira then
            novaReacao(r,7,"entrada")("recuar_investigadores",{espaco="epicentro",passos=1,ordem="assentos_a_partir_do_revelador"})
        end
        if barreira and mesa.espaco=="epicentro" and pistas>=3 then
            table.insert(r.acoes,{carta=7,tipo="proteger_arkham",pistas_da_ficha=3,
                efeito={{tipo="ler_verso",numero=5},{tipo="vitoria"}}})
        end
    end
    if ativas[8] then
        if mesa.lado_8=="face" then
            local p=novaReacao(r,8,"entrada")
            p("mito_acrescentar",{perdicao=1,explosao=1})
            p("manter_apenas_vermelho",{padrao="Estação Ferroviária"})
            p("arquivar_se_ativas",{numeros={4,6,7}})
            p("virar",{numero=8})
        end
        if mesa.espaco=="epicentro" then
            table.insert(r.acoes,{carta=8,tipo="entrar_futuro",destino="O Futuro"})
        end
        if pistas8>=5 then
            local p=novaReacao(r,8,"pistas_8")
            p("ler_verso",{numero=9,efeito="Perdido no Tempo"})
            p("vitoria")
        end
        if perdicao>=13 then
            local p=novaReacao(r,8,"perdicao")
            p("ler_verso",{numero=9,efeito="Caos Cego"})
            p("derrota")
        end
    end
    if ativas[9] and mesa.espaco=="O Futuro" and pistas>=1 then
        table.insert(r.acoes,{carta=9,tipo="ritual_futuro",habilidade="Conhecimento",modificador=-2,
            sucesso={{tipo="mover_pista_para_carta",numero=8,quantidade=1}}})
    end
    return r
end

function M.global(mesa)
    local ok,res=pcall(avaliarGlobal,mesa)
    if not ok then return nil,res end
    return res
end

function M.azathoth(mesa)
    local ok,res=pcall(avaliarAzathoth,mesa)
    if not ok then return nil,res end
    return res
end
