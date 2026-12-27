-- O Silêncio de Tsathoggua (#53 a #60).
local function avaliarTsathoggua(mesa)
    exigir(type(mesa)=="table","Informe o estado de Tsathoggua")
    local ativas={}
    for _,n in ipairs(lista(mesa.codice,"cartas ativas")) do
        exigir(n==2 or (n>=53 and n<=60),"Carta alheia a Tsathoggua")
        exigir(not ativas[n],"Carta repetida")
        ativas[n]=true
    end
    local pistas,perdicao=quantidade(mesa.pistas),quantidade(mesa.perdicao)
    local marcadores=quantidade(mesa.marcadores or 0)
    local r={reacoes={},acoes={}}
    if ativas[53] then
        if mesa.lado_53=="back" then
            if marcadores>=2 and not ativas[57] then
                novaReacao(r,53,"marcadores")("acrescentar",{numero=57})
            end
            if perdicao>=5 and not ativas[59] and not ativas[58] then
                novaReacao(r,53,"perdicao")("acrescentar",{numero=59})
            end
        elseif perdicao>=2 then
            local p=novaReacao(r,53,"perdicao")
            p("virar",{numero=53})
            p("aparecer_monstro",{atributo="aberracao",espaco="Caverna Negra",marcador="branco",elite=1})
        end
    end
    if ativas[54] then
        if mesa.lado_54=="back" then
            if mesa.verde_revelado==true and mesa.azul_revelado==true then
                local p=novaReacao(r,54,"revelados")
                p("descartar_marcadores_restantes")
                p("arquivar",{numero=54})
            elseif mesa.espaco_com_marcador==true then
                table.insert(r.acoes,{carta=54,tipo="revelar_marcador",
                    vermelho="descartar",verde={anexar=55,zona="Zona Norte"},
                    azul={anexar=56,zona="Cidade Alta"}})
            end
        elseif pistas>=2 then
            local p=novaReacao(r,54,"pistas")
            p("virar",{numero=54})
            p("distribuir_marcadores",{cores={"verde","azul","vermelho"},
                espacos={"Caverna Negra","Prédio de Ciências","Ilha Não Visitada"}})
        end
    end
    if ativas[55] and mesa.evento=="apos_encontro_zona_norte" then
        table.insert(r.acoes,{carta=55,tipo="desativar_maquina",habilidade="Observação",modificador=0,
            pistas_da_ficha=2,sucesso={{tipo="mover_marcador",cor="verde"},{tipo="arquivar",numero=55}}})
    end
    if ativas[56] and mesa.evento=="apos_encontro_cidade_alta" then
        table.insert(r.acoes,{carta=56,tipo="desativar_farol",habilidade="Determinação",modificador=0,
            pistas_da_ficha=2,sucesso={{tipo="mover_marcador",cor="azul"},{tipo="arquivar",numero=56}}})
    end
    if ativas[57] then
        if mesa.espaco=="Prédio de Ciências" and pistas>=1 then
            -- Convenção: #57 exige gastar ao menos 1 pista (491.3b não libera custo zero).
            table.insert(r.acoes,{carta=57,tipo="ciencia_alienigena",custo_minimo_pistas=1,
                custo_maximo_pistas=pistas,sucesso={{tipo="marcador_cenario",quantidade=1}}})
        end
        if marcadores>=5 then
            local p=novaReacao(r,57,"marcadores")
            p("virar",{numero=57})
            p("vitoria")
        end
    end
    if ativas[58] then
        local iniciais=quantidade(mesa.iniciais or 1)
        exigir(iniciais>=1 and iniciais<=6,"Confira investigadores iniciais")
        if mesa.derrotado==true then
            local p=novaReacao(r,58,"epico_derrotado")
            p("virar",{numero=58,efeito="Arkham Recuperada"})
            p("vitoria")
        elseif mesa.espaco_tsathoggua=="Cidade Alta" then
            local p=novaReacao(r,58,"cidade_alta")
            p("virar",{numero=58,efeito="Arkham Devorada"})
            p("derrota")
        else
            r.epico={numero=60,vida=8+4*iniciais,dano_inicial=2*marcadores,ataque=-3,evasao=0,
                dano=2,horror=2,enorme=true,espreitador=true,elite=4}
        end
    end
    if ativas[59] and perdicao>=9 then
        local p=novaReacao(r,59,"perdicao")
        p("virar",{numero=59})
        p("aparecer_epico",{numero=60,espaco="Botica de Curiosidades",dano_inicial=2*marcadores})
        p("aparecer_monstro",{atributo="cria_disforme",espaco="Morro do Carrasco",marcador="branco"})
        p("mito_substituir",{remover="branco",acrescentar="perdicao"})
        p("remover_perdicao_cenario",{quantidade=perdicao})
        p("acrescentar",{numero=58})
        p("arquivar",{numero=59})
    end
    return r
end

function M.tsathoggua(mesa)
    local ok,res=pcall(avaliarTsathoggua,mesa)
    if not ok then return nil,res end
    return res
end
