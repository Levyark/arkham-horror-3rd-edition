-- Filhos de Ithaqua (#91 a #105).
local function avaliarIthaqua(mesa)
    exigir(type(mesa)=="table","Informe o estado de Filhos de Ithaqua")
    local ativas={}
    for _,n in ipairs(lista(mesa.codice,"cartas ativas")) do
        exigir(n==61 or (n>=91 and n<=105),"Carta alheia a Filhos de Ithaqua")
        exigir(not ativas[n],"Carta repetida")
        ativas[n]=true
    end
    local pistas,perdicao=quantidade(mesa.pistas),quantidade(mesa.perdicao)
    local iniciais=quantidade(mesa.iniciais or 1)
    local r={reacoes={},acoes={},escolhas={},epicos={}}
    if ativas[91] then
        if mesa.lado_91=="back" then
            if perdicao>=4 then
                local p=novaReacao(r,91,"perdicao")
                p("acrescentar",{numero=103})
                p("arquivar",{numero=91})
            end
        else
            local p=novaReacao(r,91,"entrada")
            p("aparecer_epico",{numero=104,espaco="instavel"})
            p("virar",{numero=91})
            p("acrescentar",{numero=92})
        end
    end
    if ativas[92] then
        if mesa.wendigo_derrotado==true then
            local p=novaReacao(r,92,"wendigo_derrotado")
            p("virar",{numero=92})
            p("receber",{nome="Inuksuk",card_id=62308})
            p("sortear_duas_e_arquivar_uma",{numeros={93,94,95}})
            p("arquivar",{numero=92})
        elseif pistas>=1 then
            table.insert(r.acoes,{carta=92,tipo="ferir_wendigo",dano_por_pista=2,max_pistas=pistas})
        end
    end
    local azuis_f=quantidade(mesa.azuis_ficha or 0)
    local verdes_f=quantidade(mesa.verdes_ficha or 0)
    local brancos_f=quantidade(mesa.brancos_ficha or 0)
    if ativas[93] and quantidade(mesa.verdes_tabuleiro or 0)>=3 then
        local ops={{id="c99",passos={{tipo="acrescentar",numero=99}}}}
        if azuis_f>0 then table.insert(ops,{id="c96",passos={{tipo="acrescentar",numero=96}}}) end
        if brancos_f>0 then table.insert(ops,{id="c98",passos={{tipo="acrescentar",numero=98}}}) end
        local p=novaReacao(r,93,"verdes")
        p("arquivar",{numero=94})
        p("arquivar",{numero=95})
        p("virar",{numero=93})
        p("mover_outros_para_ficha",{cores={"branco","azul"}})
        p("arquivar",{numero=93})
        table.insert(r.escolhas,{carta=93,id="escolha_93",modo="grupo",opcoes=ops})
    end
    if ativas[94] and quantidade(mesa.azuis_tabuleiro or 0)>=3 then
        local ops={{id="c100",passos={{tipo="acrescentar",numero=100}}}}
        if verdes_f>0 then table.insert(ops,{id="c96",passos={{tipo="acrescentar",numero=96}}}) end
        if brancos_f>0 then table.insert(ops,{id="c97",passos={{tipo="acrescentar",numero=97}}}) end
        local p=novaReacao(r,94,"azuis")
        p("arquivar",{numero=93})
        p("arquivar",{numero=95})
        p("virar",{numero=94})
        p("mover_outros_para_ficha",{cores={"branco","verde"}})
        p("arquivar",{numero=94})
        table.insert(r.escolhas,{carta=94,id="escolha_94",modo="grupo",opcoes=ops})
    end
    if ativas[95] and mesa.brancos_3_cidades==true then
        local ops={{id="c101",passos={{tipo="acrescentar",numero=101}}}}
        if azuis_f>0 then table.insert(ops,{id="c97",passos={{tipo="acrescentar",numero=97}}}) end
        if verdes_f>0 then table.insert(ops,{id="c98",passos={{tipo="acrescentar",numero=98}}}) end
        local p=novaReacao(r,95,"brancos")
        p("arquivar",{numero=93})
        p("arquivar",{numero=94})
        p("virar",{numero=95})
        p("mover_outros_para_ficha",{cores={"azul","verde"}})
        p("arquivar",{numero=95})
        table.insert(r.escolhas,{carta=95,id="escolha_95",modo="grupo",opcoes=ops})
    end
    for _,n in ipairs({96,97,98,100}) do
        if ativas[n] and mesa.todos_marcadores_virados==true then
            local p=novaReacao(r,n,"marcadores_virados")
            p("virar",{numero=n})
            p("vitoria")
        end
    end
    if ativas[99] then
        if mesa.ithaqua_derrotado==true then
            local p=novaReacao(r,99,"ithaqua_derrotado")
            p("virar",{numero=99})
            p("vitoria")
        else
            table.insert(r.acoes,{carta=99,tipo="invocar_ithaqua",numero=105})
        end
    end
    if ativas[101] and mesa.todas_vizinhancas_com_branco==true then
        local p=novaReacao(r,101,"protecao_completa")
        p("virar",{numero=101})
        p("vitoria")
    end
    if ativas[102] then
        if mesa.ithaqua_derrotado==true then
            local p=novaReacao(r,102,"ithaqua_derrotado")
            p("virar",{numero=102,efeito="Único Jeito"})
            p("vitoria")
        elseif perdicao>=15 then
            local p=novaReacao(r,102,"perdicao")
            p("virar",{numero=102,efeito="Demais para Suportar"})
            p("derrota")
        end
    end
    if ativas[103] and perdicao>=10 then
        -- Convenção #103: >= 5 pistas e/ou marcadores descartados satisfaz a cláusula.
        local total=pistas+quantidade(mesa.pistas_investigadores or 0)+quantidade(mesa.marcadores_jogo or 0)
        if total>=5 then
            local p=novaReacao(r,103,"descarte_suficiente")
            p("descartar_marcadores_e_pistas",{total=total})
            p("acrescentar",{numero=102})
            p("arquivar_intervalo",{de=93,ate=101})
            p("aparecer_epico",{numero=105,espaco="instavel"})
            p("arquivar",{numero=103})
        else
            local p=novaReacao(r,103,"descarte_insuficiente")
            p("virar",{numero=103})
            p("derrota")
        end
    end
    if ativas[104] or mesa.wendigo_em_jogo==true then
        r.epicos[104]={numero=104,vida=4+2*iniciais,ataque=-1,evasao=-2,dano=1,horror=2,
            espreitador=true,alimentar=true,retaliador=true,elite=2}
    end
    if ativas[105] or mesa.ithaqua_em_jogo==true then
        -- Convenção #105: Elite 4 (+4 Vida por investigador inicial) prevalece sobre lembrete entre parênteses.
        local red=ativas[102] and 2*pistas or 0
        local hp=math.max(0,8+4*iniciais-red)
        r.epicos[105]={numero=105,vida=hp,ataque=-3,evasao=-1,dano=3,horror=2,
            movimento=2,enorme=true,cacador=true,elite=4}
    end
    return r
end

function M.ithaqua(mesa)
    local ok,res=pcall(avaliarIthaqua,mesa)
    if not ok then return nil,res end
    return res
end
