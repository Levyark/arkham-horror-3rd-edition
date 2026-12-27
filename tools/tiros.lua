-- Tiros na Escuridão (#41 a #52).
local function avaliarTiros(mesa)
    exigir(type(mesa)=="table","Informe o estado de Tiros")
    local ativas={}
    for _,n in ipairs(lista(mesa.codice,"cartas ativas")) do
        exigir(n==1 or (n>=41 and n<=52),"Carta alheia a Tiros na Escuridão")
        exigir(not ativas[n],"Carta repetida")
        ativas[n]=true
    end
    local pistas,perdicao=quantidade(mesa.pistas),quantidade(mesa.perdicao)
    local fichas41=quantidade(mesa.fichas_cenario or (pistas+perdicao))
    local dano44=quantidade(mesa.dano_cenario or 0)
    local horror44=quantidade(mesa.horror_cenario or 0)
    local vitimas=quantidade(mesa.vitimas or 0)
    local alianca=mesa.alianca -- "sheldon", "obannion" ou nil
    local r={reacoes={},acoes={},escolhas={}}
    if ativas[41] then
        if mesa.lado_41=="back" then
            if perdicao>=6 then
                local p=novaReacao(r,41,"perdicao")
                p("acrescentar",{numero=52})
                p("arquivar",{numero=41})
            end
        elseif fichas41>=3 then
            local p=novaReacao(r,41,"fichas")
            p("dano_ou_horror_cada",{quantidade=perdicao})
            p("acrescentar",{numero=51})
            p("virar",{numero=41})
        end
    end
    if ativas[42] and mesa.evento=="obannion_derrotado" then
        table.insert(r.escolhas,{carta=42,id="alianca_sheldon",modo="grupo",opcoes={
            {id="propor",passos={{tipo="embaralhar_reservados",grupo="obannion"},
                {tipo="mito",ficha="perdicao"},{tipo="receber",nome="Aleijador",card_id=43800},
                {tipo="acrescentar",numero=44,lado="sheldon"},{tipo="acrescentar",numero=45,lado="sheldon"},
                {tipo="arquivar",numero=42},{tipo="arquivar",numero=43}}},
            {id="recusar",passos={{tipo="embaralhar_um_reservado",grupo="obannion"},
                {tipo="compra_mito",alvo="lider"}}}
        }})
    end
    if ativas[43] and mesa.evento=="sheldon_derrotado" then
        table.insert(r.escolhas,{carta=43,id="alianca_obannion",modo="grupo",opcoes={
            {id="propor",passos={{tipo="embaralhar_reservados",grupo="sheldon"},
                {tipo="mito",ficha="monstro"},{tipo="receber",nome="Limpador",card_id=44600},
                {tipo="acrescentar",numero=44,lado="obannion"},{tipo="acrescentar",numero=45,lado="obannion"},
                {tipo="arquivar",numero=43},{tipo="arquivar",numero=42}}},
            {id="recusar",passos={{tipo="embaralhar_um_reservado",grupo="sheldon"},
                {tipo="compra_mito",alvo="lider"}}}
        }})
    end
    if ativas[44] then
        if alianca=="sheldon" then
            if mesa.espaco=="Fortaleza Sheldon" then
                table.insert(r.acoes,{carta=44,tipo="atacar_rival",habilidade="Influência",modificador=0,
                    alvo="obannion",dano=2,dinheiro=1})
            end
            if dano44>=4 then
                local p=novaReacao(r,44,"dano_cenario")
                p("remover_dano_cenario",{quantidade=dano44})
                p("acrescentar",{numero=49})
                p("arquivar",{numero=44})
                p("arquivar",{numero=45})
            end
        elseif alianca=="obannion" then
            if mesa.espaco=="Fortaleza O'Bannion" then
                table.insert(r.acoes,{carta=44,tipo="atacar_rival",habilidade="Influência",modificador=0,
                    alvo="sheldon",dano=2,concentrar=1})
            end
            if horror44>=4 then
                local p=novaReacao(r,44,"horror_cenario")
                p("remover_horror_cenario",{quantidade=horror44})
                p("acrescentar",{numero=48})
                p("arquivar",{numero=44})
                p("arquivar",{numero=45})
            end
        end
    end
    if ativas[45] then
        if (alianca=="sheldon" and mesa.espaco=="Fortaleza O'Bannion") or
           (alianca=="obannion" and mesa.espaco=="Fortaleza Sheldon") then
            table.insert(r.acoes,{carta=45,tipo="jogo_duplo",habilidade="Influência",modificador=-1,
                sucesso={{tipo="acrescentar",numero=46}}})
        end
        if mesa.evento=="acerto" then
            local rival=alianca=="obannion" and "sheldon" or "obannion"
            local local_p=alianca=="obannion" and "Docas do Rio" or "La Bella Luna"
            table.insert(r.escolhas,{carta=45,id="acerto_45",modo="grupo",opcoes={
                {id="monstro",passos={{tipo="aparecer_monstro",atributo=rival}}},
                {id="perdicao",passos={{tipo="perdicao",espaco=local_p,quantidade=1}}}
            }})
        end
    end
    if ativas[46] then
        if mesa.evento=="acerto" then
            novaReacao(r,46,"acerto")("virar",{numero=46})
        elseif mesa.lado_46=="back" then
            if dano44==horror44 then
                local p=novaReacao(r,46,"equilibrio")
                p("remover_dano_horror_cenario")
                p("virar",{numero=46})
            elseif mesa.marcador_branco_46==true then
                local p=novaReacao(r,46,"desequilibrio_reincidente")
                p("dano_horror_todos_e_aliados",{dano=1,horror=1})
                p("remover_dano_horror_cenario")
                p("acrescentar",{numero=47})
                p("arquivar",{numero=46})
            else
                local p=novaReacao(r,46,"desequilibrio")
                p("dano_horror_todos_e_aliados",{dano=1,horror=1})
                p("remover_dano_horror_cenario")
                p("colocar_marcador_branco",{numero=46})
                p("virar",{numero=46})
            end
        else
            table.insert(r.acoes,{carta=46,tipo="acalmar_ruas",habilidade="Influência",modificador=0,
                efeito="descartar_perdicao_ou_humano_por_sucesso"})
        end
    end
    if ativas[47] and vitimas>=4 then
        local p=novaReacao(r,47,"vitimas")
        p("virar",{numero=47})
        p("derrota",{vencedores="nenhum"})
    end
    if ativas[48] and mesa.bases_sheldon_restantes==0 then
        local p=novaReacao(r,48,"bases_derrotadas")
        p("virar",{numero=48})
        p("vitoria",{vencedores="obannion"})
    end
    if ativas[49] and mesa.fortaleza_obannion_derrotada==true then
        local p=novaReacao(r,49,"fortaleza_derrotada")
        p("virar",{numero=49})
        p("vitoria",{vencedores="sheldon"})
    end
    if ativas[50] then
        local p_sh=quantidade(mesa.pistas_sheldon or 0)
        local p_ob=quantidade(mesa.pistas_obannion or 0)
        if p_sh>=4 and p_ob>=4 then
            local p=novaReacao(r,50,"paz")
            p("virar",{numero=50})
            p("vitoria",{vencedores="investigadores"})
        end
        if mesa.espaco=="Fortaleza Sheldon" or mesa.espaco=="Fortaleza O'Bannion" then
            table.insert(r.acoes,{carta=50,tipo="quebrar_elos",habilidade="Determinação",modificador=-1,
                efeito="mover_pistas_para_fortaleza"})
        end
    end
    if ativas[51] then
        if mesa.lado_51=="back" then
            if pistas>=6 then
                local p=novaReacao(r,51,"pistas")
                p("acrescentar",{numero=50})
                p("arquivar",{numero=51})
            end
        elseif pistas>=4 then
            local p=novaReacao(r,51,"pistas")
            p("mito",{ficha="branco"})
            p("virar",{numero=51})
        end
    end
    if ativas[52] and perdicao>=12 then
        local p=novaReacao(r,52,"perdicao")
        p("virar",{numero=52})
        p("derrota",{vencedores="nenhum"})
    end
    return r
end

function M.tiros(mesa)
    local ok,res=pcall(avaliarTiros,mesa)
    if not ok then return nil,res end
    return res
end
