-- O Lamento dos Mortos (#135 a #149).
local function avaliarLamento(mesa)
    exigir(type(mesa)=="table","Informe o estado de O Lamento dos Mortos")
    local ativas={}
    for _,n in ipairs(lista(mesa.codice,"cartas ativas")) do
        exigir(n==1 or (n>=135 and n<=149),"Carta alheia a O Lamento dos Mortos")
        exigir(not ativas[n],"Carta repetida")
        ativas[n]=true
    end
    local pistas,perdicao=quantidade(mesa.pistas),quantidade(mesa.perdicao)
    local iniciais=quantidade(mesa.iniciais or 1)
    local r={reacoes={},acoes={},epicos={}}
    if ativas[135] and mesa.evento=="ficha_branca" then
        -- Convenção #135: "ficha do caminho oculto" = peça Caminho Oculto.
        novaReacao(r,135,"ficha_branca")("rotacionar_caminho_oculto",{sentido="horario"})
    end
    if ativas[136] then
        if mesa.lado_136~="back" and mesa.espectadores_tabuleiro==0 then
            local p=novaReacao(r,136,"sem_espectadores")
            p("acrescentar",{numero=139})
            p("virar",{numero=136})
        end
        if mesa.espaco_com_espectador==true then
            table.insert(r.acoes,{carta=136,tipo="resgatar_espectador",
                ganhar_aliado=true,pista_cenario=(mesa.lado_136~="back" and 1 or 0)})
        end
    end
    if ativas[137] then
        if mesa.lado_137=="back" then
            if perdicao>=9 then
                local p=novaReacao(r,137,"perdicao")
                p("acrescentar",{numero=138})
                p("arquivar",{numero=137})
            end
        elseif perdicao>=3 then
            local p=novaReacao(r,137,"perdicao")
            p("virar",{numero=137})
            p("mito_acrescentar",{monstro=1,branco=1})
            p("colocar_espectador",{espaco="instavel"})
        end
    end
    if ativas[138] then
        if mesa.evento=="entrada_138" then
            local p=novaReacao(r,138,"entrada")
            p("colocar_espectador",{espaco="instavel"})
            if mesa.gug_em_jogo==true then
                p("dano_engajados_e_descartar",{numero=145,dano=1})
            end
            p("aparecer_epico",{numero=146,espaco="Cidade dos Gugs"})
        end
        if mesa.evento=="profeta_derrotado" then
            novaReacao(r,138,"profeta_derrotado")("embaralhar_no_topo_manchetes",{numero=146,cartas_do_topo=2})
        end
        if perdicao>=13 then
            local p=novaReacao(r,138,"perdicao")
            p("virar",{numero=138})
            p("derrota")
        end
    end
    if ativas[139] and pistas>=3 then
        local p=novaReacao(r,139,"pistas")
        p("virar",{numero=139})
        if mesa.profeta_em_jogo~=true then
            p("aparecer_epico",{numero=145,espaco="instavel"})
        end
        p("colocar_espectador",{espaco="mais_perdicao"})
        p("distribuir_marcadores",{cores={"verde","verde","azul","azul","vermelho","vermelho"}})
        p("acrescentar",{numero=140})
        p("arquivar",{numero=139})
    end
    if ativas[140] then
        if quantidade(mesa.cores_reveladas or 0)>=2 then
            local p=novaReacao(r,140,"cores_reveladas")
            p("descartar_nao_revelados")
            if mesa.vermelho_revelado==true then p("acrescentar",{numero=141}) end
            if mesa.azul_revelado==true then p("acrescentar",{numero=142}) end
            if mesa.verde_revelado==true then p("acrescentar",{numero=143}) end
            p("arquivar",{numero=140})
        elseif mesa.espaco_com_marcador==true and pistas>=2 then
            table.insert(r.acoes,{carta=140,tipo="revelar_marcador",pistas_da_ficha=2})
        end
    end
    if ativas[141] then
        if mesa.espaco=="Cidade dos Gugs" then
            local custo=(quantidade(mesa.vermelhos_gugs or 0)>=2) and 1 or 2
            if pistas>=custo then
                table.insert(r.acoes,{carta=141,tipo="libertar_receptaculos",habilidade="Observação",
                    modificador=0,pistas_da_ficha=custo,
                    sucesso={{tipo="virar",numero=141},
                        {tipo=ativas[144] and "colocar_espectador" or "acrescentar",numero=144},
                        {tipo="arquivar",numero=141}}})
            end
        end
    end
    if ativas[142] then
        if mesa.evento=="entrada_142" then
            local azuis=quantidade(mesa.azuis_revelados or 1)
            local p=novaReacao(r,142,"entrada")
            p("inserir_encontro_subterraneo",{numeros={147,148,149},no_topo=(azuis>=2)})
        end
        if mesa.evento=="azul_para_ficha" then
            -- Convenção #142: gasto coletivo de 1 pista total da ficha evita 1 dano e 1 horror em todos.
            local p=novaReacao(r,142,"filacterio_destruido")
            p("dano_horror_todos_salvo_pista_coletiva",{pistas_coletivo=1,dano=1,horror=1})
            p("virar",{numero=142})
            if ativas[144] then
                p("colocar_espectador",{espaco="instavel"})
            else
                p("acrescentar",{numero=144})
            end
            p("arquivar",{numero=142})
        end
    end
    if ativas[143] then
        if quantidade(mesa.verdes_143 or 0)>=3 then
            local p=novaReacao(r,143,"verdes_completos")
            p("mover_marcador_para_ficha",{cor="verde"})
            p("virar",{numero=143})
            if ativas[144] then
                p("colocar_espectador",{espaco="instavel"})
            else
                p("acrescentar",{numero=144})
            end
            p("arquivar",{numero=143})
        elseif mesa.evento=="apos_defender_instavel" and pistas>=1 then
            table.insert(r.acoes,{carta=143,tipo="reforcar_selo",pistas_da_ficha=1})
        end
    end
    if ativas[144] then
        if quantidade(mesa.marcadores_ficha or 0)>=3 then
            local p=novaReacao(r,144,"marcadores_ficha")
            p("virar",{numero=144})
            p("vitoria")
        elseif mesa.espaco=="Caminho Oculto" and pistas>=2 then
            table.insert(r.acoes,{carta=144,tipo="romper_vinculo",pistas_da_ficha=2,fichas_mito=2})
        end
    end
    if ativas[145] or mesa.gug_em_jogo==true then
        r.epicos[145]={numero=145,vida=4+iniciais,ataque=-1,evasao=-1,dano=2,horror=2,
            enorme=true,espreitador=true,espolio=false,elite=1}
    end
    if ativas[146] or mesa.profeta_em_jogo==true then
        -- Convenção #146: Elite 2 aplica-se ao Profeta de Mnar (lembrete 'Gug' ignorado).
        r.epicos[146]={numero=146,vida=6+2*iniciais,ataque=-2,evasao=-1,dano=2,horror=2,
            enorme=true,espreitador=true,espolio=false,elite=2}
    end
    return r
end

function M.lamento(mesa)
    local ok,res=pcall(avaliarLamento,mesa)
    if not ok then return nil,res end
    return res
end
