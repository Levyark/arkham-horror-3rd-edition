-- Tiranos da Ruína (#62 a #75).
local function avaliarTiranos(mesa)
    exigir(type(mesa)=="table","Informe o estado de Tiranos")
    local ativas={}
    for _,n in ipairs(lista(mesa.codice,"cartas ativas")) do
        exigir(n==61 or (n>=62 and n<=75),"Carta alheia a Tiranos da Ruína")
        exigir(not ativas[n],"Carta repetida")
        ativas[n]=true
    end
    local pistas,perdicao=quantidade(mesa.pistas),quantidade(mesa.perdicao)
    local reliquias=quantidade(mesa.reliquias_coletivo or 0)
    local r={reacoes={},acoes={},escolhas={},epicos={}}
    if ativas[62] then
        if mesa.lado_62=="back" then
            if perdicao>=8 then
                local p=novaReacao(r,62,"perdicao")
                p("acrescentar",{numero=73})
                p("arquivar",{numero=62})
            end
        elseif perdicao>=4 then
            novaReacao(r,62,"perdicao")("virar",{numero=62})
        end
    end
    if ativas[63] and pistas>=2 then
        local p=novaReacao(r,63,"pistas")
        p("virar",{numero=63})
        p("criar_baralho_investigacoes",{numeros={68,69,70,71}})
        p("acrescentar",{numero=64})
        p("arquivar",{numero=63})
    end
    if ativas[64] then
        local rev=quantidade(mesa.reliquias_reveladas or 0)
        if rev>=1 and not ativas[65] and not ativas[66] and not ativas[67] and not mesa.c65_arquivada then
            novaReacao(r,64,"primeira_reliquia")("acrescentar",{numero=65})
        end
        if rev>=3 and mesa.lado_64~="back" then
            local p=novaReacao(r,64,"tres_reliquias")
            p("virar",{numero=64})
            p("descartar_rotas")
            p("mito_substituir",{remover="monstro",acrescentar="branco"})
        end
    end
    if ativas[65] then
        -- Convenção: verificação coletiva (< 3 relíquias abissais entre todos os investigadores).
        local opcoes={
            {id="dagon",passos={{tipo="descartar_reliquia"},
                {tipo="aparecer_epico",numero=74,espaco="Recife do Diabo"},
                {tipo="acrescentar",numero=66}}},
            {id="hidra",passos={{tipo="descartar_reliquia"},
                {tipo="aparecer_epico",numero=75,espaco="Recife do Diabo"},
                {tipo="acrescentar",numero=67}}},
        }
        if reliquias<3 then
            table.insert(opcoes,{id="arquivar",passos={{tipo="arquivar",numero=65}}})
        end
        table.insert(r.escolhas,{carta=65,id="escolha_65",modo="grupo",opcoes=opcoes})
    end
    if ativas[66] then
        if mesa.lado_66=="back" then
            if mesa.hidra_derrotada==true then
                local p=novaReacao(r,66,"hidra_derrotada")
                p("virar",{numero=65})
                p("vitoria")
            end
        elseif mesa.dagon_derrotado==true and mesa.evento=="acerto" then
            local p=novaReacao(r,66,"dagon_derrotado")
            p("virar",{numero=66})
            p("aparecer_epico",{numero=75,espaco="Recife do Diabo"})
        end
    end
    if ativas[67] then
        if mesa.lado_67=="back" then
            if mesa.dagon_derrotado==true then
                local p=novaReacao(r,67,"dagon_derrotado")
                p("virar",{numero=65})
                p("vitoria")
            end
        elseif mesa.hidra_derrotada==true and mesa.evento=="acerto" then
            local p=novaReacao(r,67,"hidra_derrotada")
            p("virar",{numero=67})
            p("aparecer_epico",{numero=74,espaco="Recife do Diabo"})
        end
    end
    if ativas[72] then
        if mesa.dagon_derrotado==true and mesa.hidra_derrotada==true then
            local p=novaReacao(r,72,"ambos_derrotados")
            p("virar",{numero=72,efeito="Vitória Sangrenta"})
            p("vitoria")
        elseif mesa.evento=="acerto" and mesa.dano_dagon~=nil and mesa.dano_hidra~=nil then
            local da,dh=quantidade(mesa.dano_dagon),quantidade(mesa.dano_hidra)
            -- Convenção #72: encerrar quando |dano_A - dano_B| <= 1.
            local total=da+dh
            local menor=math.floor(total/2)
            local maior=total-menor
            local novo_d,novo_h=da,dh
            if da>dh then novo_d,novo_h=maior,menor elseif dh>da then novo_d,novo_h=menor,maior end
            novaReacao(r,72,"acerto_redistribuir")("redistribuir_dano",
                {dano_dagon=novo_d,dano_hidra=novo_h})
        end
    end
    if ativas[73] then
        if mesa.lado_73=="back" then
            if perdicao>=12 then
                local p=novaReacao(r,73,"perdicao")
                p("ler_verso",{numero=72,efeito="Eles se Alimentam; Eles se Erguem"})
                p("derrota")
            end
        else
            local p=novaReacao(r,73,"entrada")
            p("aparecer_epico",{numero=74,espaco="Recife do Diabo",se_no_arquivo=true})
            p("aparecer_epico",{numero=75,espaco="Recife do Diabo",se_no_arquivo=true})
            p("arquivar_outras_nao_rumor",{exceto=61})
            p("acrescentar",{numero=72})
            p("virar",{numero=73})
        end
    end
    local iniciais=quantidade(mesa.iniciais or 1)
    if ativas[74] or mesa.dagon_em_jogo==true then
        r.epicos[74]={numero=74,vida=4+3*iniciais,ataque=-1,evasao=0,dano=1,horror=2,
            enorme=true,espreitador=true,retaliador=true,elite=3,atributos={"Abissal","Arauto"}}
    end
    if ativas[75] or mesa.hidra_em_jogo==true then
        r.epicos[75]={numero=75,vida=4+3*iniciais,ataque=-1,evasao=0,dano=1,horror=2,
            movimento=1,enorme=true,cacador=true,perseguidor=true,elite=3,atributos={"Abissal","Arauto"}}
    end
    return r
end

function M.tiranos(mesa)
    local ok,res=pcall(avaliarTiranos,mesa)
    if not ok then return nil,res end
    return res
end
