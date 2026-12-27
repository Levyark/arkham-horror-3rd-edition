-- A Lanterna Fria (#76 a #90).
local function avaliarLanterna(mesa)
    exigir(type(mesa)=="table","Informe o estado de A Lanterna Fria")
    local ativas={}
    for _,n in ipairs(lista(mesa.codice,"cartas ativas")) do
        exigir(n==2 or (n>=76 and n<=90),"Carta alheia a A Lanterna Fria")
        exigir(not ativas[n],"Carta repetida")
        ativas[n]=true
    end
    local pistas,perdicao=quantidade(mesa.pistas),quantidade(mesa.perdicao)
    local pistas90=quantidade(mesa.pistas_90 or 0)
    local r={reacoes={},acoes={},escolhas={}}
    if ativas[76] then
        if mesa.lado_76=="back" then
            table.insert(r.escolhas,{carta=76,id="rota_76",modo="grupo",opcoes={
                {id="infiltrar",passos={{tipo="acrescentar",numero=77},
                    {tipo="acrescentar",numero=84,lado="back"},{tipo="arquivar",numero=76}}},
                {id="interrogar",passos={{tipo="acrescentar",numero=78},
                    {tipo="acrescentar",numero=84,lado="back"},{tipo="arquivar",numero=76}}}
            }})
        else
            if pistas>=2 then novaReacao(r,76,"pistas")("virar",{numero=76}) end
            if perdicao>=4 then
                local p=novaReacao(r,76,"perdicao")
                p("acrescentar",{numero=84,lado="face"})
                p("arquivar",{numero=76})
            end
        end
    end
    if ativas[77] then
        if mesa.lado_77=="back" and pistas>=2 then
            table.insert(r.acoes,{carta=77,tipo="expor_clube",pistas_da_ficha=2,explosao=1,
                efeito={{tipo="acrescentar",numero=79,lado="face"},
                        {tipo="acrescentar",numero=82},{tipo="arquivar",numero=77}}})
        elseif mesa.espaco=="Colégio Hall" then
            table.insert(r.acoes,{carta=77,tipo="conseguir_convite",habilidade="Influência",meta=6,
                sucesso={{tipo="virar",numero=77}}})
        end
    end
    if ativas[78] then
        if mesa.lado_78=="back" then
            if mesa.declan_derrotado==true then
                local p=novaReacao(r,78,"declan_derrotado")
                p("acrescentar",{numero=79,lado="back"})
                p("acrescentar",{numero=82})
                p("arquivar",{numero=78})
            end
        elseif mesa.no_instavel==true then
            table.insert(r.acoes,{carta=78,tipo="rastrear_declan",habilidade="Observação",modificador=-1,
                pistas_da_ficha=2,sucesso={{tipo="virar",numero=78}}})
        end
    end
    if ativas[80] then
        if mesa.lado_80=="back" then
            local p=novaReacao(r,80,"ao_virar")
            p("distribuir_marcadores",{cores={"azul","verde","branco","branco","branco"}})
            p("acrescentar",{numero=81})
            p("arquivar",{numero=80})
        elseif mesa.no_instavel==true and pistas>=4 then
            table.insert(r.acoes,{carta=80,tipo="encontrar_propriedades",pistas_da_ficha=4,
                sucesso={{tipo="virar",numero=80}}})
        end
    end
    if ativas[81] and mesa.marcador_azul_revelado==true and mesa.lado_81~="back" then
        local p=novaReacao(r,81,"marcador_azul")
        p("virar",{numero=81})
        p("aparecer_monstro",{atributo="fera_lunar"})
        p("acrescentar",{numero=82})
    end
    if ativas[82] and mesa.espaco=="Colégio Hall" then
        table.insert(r.acoes,{carta=82,tipo="roubar_lanterna",habilidade="Observação",modificador=-1,meta=4,
            sucesso={{tipo="virar",numero=82},{tipo="receber",numero=90},
                {tipo="aparecer_epico",numero=89,espaco="Colégio Hall"},
                {tipo="acrescentar",numero=83},{tipo="arquivar",numero=82}}})
    end
    if ativas[83] then
        if mesa.lado_83=="back" then
            if pistas90>=3 then
                local p=novaReacao(r,83,"pistas_lanterna")
                p("ler_verso",{numero=90,efeito="A Máscara Quebrada"})
                p("vitoria")
            end
            if mesa.evento=="acerto" then
                local p=novaReacao(r,83,"acerto")
                p("aparecer_epico",{numero=89,espaco="instavel"})
                p("perdicao_cenario",{quantidade=1})
                p("virar",{numero=83})
            end
            if mesa.espaco_com_lanterna==true and pistas>=1 then
                table.insert(r.acoes,{carta=83,tipo="purificar_lanterna",habilidade="Conhecimento",modificador=0})
            end
        else
            if mesa.homem_exangue_derrotado==true then
                novaReacao(r,83,"epico_derrotado")("virar",{numero=83})
            end
            if mesa.espaco_com_lanterna==true and pistas>=1 then
                table.insert(r.acoes,{carta=83,tipo="purificar_lanterna",habilidade="Conhecimento",modificador=-2})
            end
        end
    end
    if ativas[84] then
        if mesa.lado_84~="back" and pistas>=2 then
            local p=novaReacao(r,84,"pistas")
            p("virar",{numero=84})
            p("acrescentar",{numero=80})
        end
        if perdicao>=8 and not ativas[85] and not ativas[86] then
            local p=novaReacao(r,84,"perdicao")
            p("acrescentar",{numero=85})
            if mesa.lado_84=="back" then p("arquivar",{numero=84}) end
        end
    end
    if ativas[85] and perdicao>=12 then
        -- Convenção #85–#90: causa 4 danos por pista em #90 (0 se arquivada); arquiva #77–#84/#90 e acrescenta #86.
        local p=novaReacao(r,85,"perdicao")
        p("virar",{numero=85})
        if mesa.epico_em_jogo==true then
            if mesa.lanterna_ativa==true then
                p("mover_epico_para_portador",{numero=89,artefato=90})
            end
        else
            p("aparecer_epico",{numero=89,espaco="Colégio Hall"})
        end
        p("arquivar_intervalo",{de=77,ate=84})
        p("derrotar_nao_epicos")
        p("causar_dano_epico",{numero=89,quantidade=4*(mesa.lanterna_ativa==true and pistas90 or 0)})
        if mesa.lanterna_ativa==true then p("arquivar",{numero=90}) end
        p("acrescentar",{numero=86})
        p("arquivar",{numero=85})
    end
    if ativas[86] then
        if mesa.homem_exangue_derrotado==true then
            local p=novaReacao(r,86,"epico_derrotado")
            p("virar",{numero=86,efeito="Muitas Almas Perdidas"})
            p("vitoria")
        elseif perdicao>=16 then
            local p=novaReacao(r,86,"perdicao")
            p("virar",{numero=86,efeito="Levados"})
            p("derrota")
        end
    end
    if ativas[87] then
        if mesa.lado_87=="back" then
            if quantidade(mesa.concentracoes_87 or 0)>=3 then
                local p=novaReacao(r,87,"concentracoes")
                p("acrescentar",{numero=88})
                p("arquivar",{numero=87})
            end
        elseif mesa.evento=="acerto" and quantidade(mesa.perdicao_87 or 0)<=1 then
            novaReacao(r,87,"acerto")("virar",{numero=87})
        end
    end
    if ativas[88] and mesa.lado_88~="back" then
        table.insert(r.escolhas,{carta=88,id="escolha_88",modo="grupo",opcoes={
            {id="aposentar",passos={{tipo="aposentar_investigador"},
                {tipo="abencoado_ou_curar"},{tipo="arquivar",numero=88}}},
            {id="nodens",passos={{tipo="virar",numero=88}}}
        }})
    end
    if ativas[89] or mesa.epico_em_jogo==true then
        local iniciais=quantidade(mesa.iniciais or 1)
        r.epico={numero=89,vida=4+4*iniciais,ataque=-2,evasao=0,dano=2,horror=2,
            enorme=true,espreitador=true,elite=4}
    end
    return r
end

function M.lanterna(mesa)
    local ok,res=pcall(avaliarLanterna,mesa)
    if not ok then return nil,res end
    return res
end
