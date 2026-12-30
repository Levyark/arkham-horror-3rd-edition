-- Sonhos de R'lyeh (#106 a #120).
local function avaliarSonhos(mesa)
    exigir(type(mesa)=="table","Informe o estado de Sonhos de R'lyeh")
    local ativas={}
    for _,n in ipairs(lista(mesa.codice,"cartas ativas")) do
        exigir(n==1 or n==39 or n==40 or n==75 or (n>=106 and n<=120),"Carta alheia a Sonhos de R'lyeh")
        exigir(not ativas[n],"Carta repetida")
        ativas[n]=true
    end
    local pistas,perdicao=quantidade(mesa.pistas),quantidade(mesa.perdicao)
    local r={reacoes={},acoes={},escolhas={}}
    if ativas[106] then
        if mesa.lado_106=="back" then
            if quantidade(mesa.investigacoes_restantes or 4)==1 then
                local p=novaReacao(r,106,"ultima_carta")
                p("acrescentar_restante",{numeros={117,118,119,120}})
                p("arquivar",{numero=106})
                p("arquivar",{numero=107})
            end
        elseif pistas>=2 then
            novaReacao(r,106,"pistas")("virar",{numero=106})
        end
    end
    if ativas[107] and perdicao>=4 then
        -- Convenção #107: 'ao códice' significa devolver ao arquivo.
        local p=novaReacao(r,107,"perdicao")
        p("virar",{numero=107})
        p("acrescentar_aleatoria",{numeros={117,118,119,120}})
        p("descartar_pistas_ficha",{quantidade=math.min(2,pistas)})
        p("arquivar",{numero=106})
        p("arquivar",{numero=107})
    end
    if ativas[108] and pistas>=2 then
        local p=novaReacao(r,108,"pistas")
        p("descartar_pistas_ficha",{quantidade=2})
        p("virar",{numero=108})
        p("acrescentar_aleatoria",{numeros={109,110,111,112}})
        p("arquivar",{numero=108})
    end
    if ativas[109] then
        if mesa.cthulhu_derrotado==true then
            local p=novaReacao(r,109,"cthulhu_derrotado")
            p("virar",{numero=109})
            p("vitoria")
        elseif mesa.espaco=="ritual" then
            table.insert(r.acoes,{carta=109,tipo="invocar_cthulhu",numero=40})
        end
    end
    if ativas[110] and mesa.espaco=="templo" then
        table.insert(r.acoes,{carta=110,tipo="chamar_federais",habilidade="Influência",modificador=-2,meta=5,pistas_por_sucesso=1,
            sucesso={{tipo="virar",numero=110},{tipo="vitoria"}}})
    end
    if ativas[111] and mesa.vizinhanca_ritual_completa==true then
        local p=novaReacao(r,111,"protecao_completa")
        p("virar",{numero=111})
        p("vitoria")
    end
    if ativas[112] then
        if mesa.evento=="acerto" and mesa.bomba_no_templo==true then
            local p=novaReacao(r,112,"bomba")
            p("virar",{numero=112})
            p("vitoria")
        elseif mesa.espaco=="templo" and pistas>=2 then
            table.insert(r.acoes,{carta=112,tipo="armar_bomba",pistas_da_ficha=2})
        end
    end
    local visoes={
        [113]={cidade=117,epico=39,espaco_epico="Ponta do Falcão",custo="2 horrores diretos",hab="Conhecimento"},
        [114]={cidade=118,custo="1 concentração",hab="Determinação"},
        [115]={cidade=119,custo="2 danos diretos",hab="Força"},
        [116]={cidade=120,epico=75,espaco_epico="Farol da Ponta Norte",custo="1 dano direto + 1 horror direto",hab="Determinação"},
    }
    for _,n in ipairs({113,114,115,116}) do
        local info=visoes[n]
        if ativas[n] then
            local lado=mesa["lado_"..n]
            if lado=="back" then
                table.insert(r.escolhas,{carta=n,id="deter_"..n,modo="individual",opcoes={
                    {id="tentar",custo=info.custo,habilidade=info.hab,comparar_perdicao=info.cidade,
                        sucesso={{tipo="mover_perdicao_para_carta",numero=info.cidade,quantidade=1},
                            {tipo="virar",numero=n,reaplicar_entrada=false}}},
                    {id="nao_tentar",passos={{tipo="derrota"}}}
                }})
            elseif perdicao>=10 then
                novaReacao(r,n,"perdicao")("virar",{numero=n})
            elseif info.epico and mesa["entrada_feita_"..n]~=true then
                novaReacao(r,n,"entrada_inicial")("aparecer_epico",{numero=info.epico,espaco=info.espaco_epico})
            end
        end
    end
    local cidades={
        [117]={prox=113,regiao="Innsmouth",pecas={"Vila de Innsmouth","Costa de Innsmouth"},
            perdicao="Ponta do Falcão",monstro="Cadeia de Innsmouth",
            vermelho="Ordem Esotérica de Dagon",azul="Hospedaria Gilman"},
        [118]={prox=114,regiao="Kingsport",pecas={"Kingsport Central","Porto de Kingsport"},
            perdicao="Hospital Congregacional",monstro="O Corda e Âncora",
            vermelho="Farol da Ponta Norte",azul="Colégio Hall"},
        [119]={prox=115,regiao="Innsmouth",pecas={"Vila de Innsmouth","Costa de Innsmouth"},
            perdicao="Ordem Esotérica de Dagon",monstro="Hospedaria Gilman",
            vermelho="Refinaria Marsh",azul="Cadeia de Innsmouth"},
        [120]={prox=116,regiao="Kingsport",pecas={"Kingsport Central","Porto de Kingsport"},
            perdicao="Farol da Ponta Norte",monstro="Colégio Hall",
            vermelho="Hospital Congregacional",azul="Lar de São Erasmo"},
    }
    for _,n in ipairs({117,118,119,120}) do
        local info=cidades[n]
        if ativas[n] then
            if mesa["lado_"..n]=="back" then
                if perdicao>=7 and not ativas[info.prox] then
                    novaReacao(r,n,"perdicao")("acrescentar",{numero=info.prox})
                end
            else
                -- Convenção #117–#120: embaralha descarte + 8 reservados no baralho de eventos existente.
                local p=novaReacao(r,n,"entrada")
                p("adicionar_pecas",{pecas=info.pecas})
                p("mesclar_eventos_reservados",{regiao=info.regiao,quantidade=8})
                p("colocar_marcadores",{vermelho=info.vermelho,azul=info.azul})
                p("aparecer_monstro",{espaco=info.monstro})
                p("acrescentar",{numero=108})
                p("virar",{numero=n})
            end
        end
    end
    return r
end

function M.sonhos(mesa)
    local ok,res=pcall(avaliarSonhos,mesa)
    if not ok then return nil,res end
    return res
end
