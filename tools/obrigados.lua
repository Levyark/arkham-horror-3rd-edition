-- Obrigados a Servir (#121 a #134).
local function avaliarObrigados(mesa)
    exigir(type(mesa)=="table","Informe o estado de Obrigados a Servir")
    local ativas={}
    for _,n in ipairs(lista(mesa.codice,"cartas ativas")) do
        exigir(n==2 or n==25 or (n>=121 and n<=134),"Carta alheia a Obrigados a Servir")
        exigir(not ativas[n],"Carta repetida")
        ativas[n]=true
    end
    local pistas,perdicao=quantidade(mesa.pistas),quantidade(mesa.perdicao)
    local pistas121=quantidade(mesa.pistas_121 or 0)
    local pistas126=quantidade(mesa.pistas_126 or 0)
    local r={reacoes={},acoes={},escolhas={}}
    if ativas[121] then
        if mesa.lado_121=="back" then
            if perdicao>=3 then
                local p=novaReacao(r,121,"perdicao")
                p("acrescentar",{numero=124})
                p("arquivar",{numero=121})
            end
        else
            if mesa.evento=="pista_recebida" then
                local p=novaReacao(r,121,"desvio_pista")
                p("colocar_pista_carta",{numero=121,quantidade=1})
                p("colocar_monstro_loja_fundo")
            end
            if pistas121>=2 then
                local p=novaReacao(r,121,"pistas_121")
                p("descartar_pistas_carta",{numero=121,quantidade=pistas121})
                p("virar",{numero=121})
                p("acrescentar",{numero=122})
                p("ocultar_sob_carta",{alvo=122,numeros={131,132,133,134}})
                if perdicao>=3 then p("arquivar",{numero=121}) end
            elseif perdicao>=3 and not ativas[124] then
                novaReacao(r,121,"perdicao")("acrescentar",{numero=124})
            end
        end
    end
    if ativas[122] then
        if mesa.espaco=="Loja do Crepúsculo Prateado" then
            table.insert(r.acoes,{carta=122,tipo="apresentar_evidencias",
                sucesso={{tipo="virar",numero=122},{tipo="revelar_sob_carta",alvo=122},
                    {tipo="arquivar",numero=122}}})
        end
        if mesa.evento=="revelar_apelo" and mesa.apelo_numero~=nil then
            local ap=mesa.apelo_numero
            exigir(ap>=131 and ap<=134,"Apelo à Loja inválido")
            local p=novaReacao(r,ap,"revelar_apelo")
            p("descartar_pistas_ficha",{quantidade=pistas})
            if ap==131 then
                if pistas==0 then
                    p("acrescentar",{numero=128}); p("explosao_portais")
                elseif pistas<=2 then
                    p("acrescentar",{numero=129}); p("explosao_portais"); p("pistas_cenario",{quantidade=1})
                elseif pistas==3 then
                    p("acrescentar",{numero=129}); p("pistas_cenario",{quantidade=1})
                else
                    p("acrescentar",{numero=130}); p("pistas_cenario",{quantidade=2})
                end
            elseif ap==132 then
                if pistas<=2 then
                    p("acrescentar",{numero=128})
                elseif pistas<=4 then
                    p("acrescentar",{numero=129}); p("pistas_cenario",{quantidade=1})
                elseif pistas==5 then
                    p("acrescentar",{numero=130}); p("pistas_cenario",{quantidade=2}); p("receber_feiticos",{quantidade=1})
                else
                    p("acrescentar",{numero=130}); p("pistas_cenario",{quantidade=3}); p("receber_feiticos",{quantidade=2})
                end
            elseif ap==133 then
                if pistas==0 then
                    p("acrescentar",{numero=128}); p("perdicao_instavel",{quantidade=1})
                elseif pistas<=2 then
                    p("acrescentar",{numero=128})
                elseif pistas==3 then
                    p("acrescentar",{numero=129}); p("pistas_cenario",{quantidade=1}); p("espalhar_perdicao",{quantidade=1})
                else
                    p("acrescentar",{numero=130}); p("pistas_cenario",{quantidade=2})
                end
            else -- 134
                if pistas<=1 then
                    p("acrescentar",{numero=128})
                elseif pistas<=4 then
                    p("acrescentar",{numero=129}); p("pistas_cenario",{quantidade=1})
                elseif pistas==5 then
                    p("acrescentar",{numero=130}); p("pistas_cenario",{quantidade=2}); p("acrescentar",{numero=25,lado="face"})
                else
                    p("acrescentar",{numero=130}); p("pistas_cenario",{quantidade=3}); p("acrescentar",{numero=25,lado="face"})
                end
            end
            p("arquivar",{numero=ap})
        end
    end
    if ativas[123] then
        local marc_f=quantidade(mesa.marcadores_ficha or 0)
        if mesa.lado_123=="back" then
            if mesa.cores_distintas_ficha==3 then
                novaReacao(r,123,"tres_cores")("virar",{numero=130})
            end
            table.insert(r.acoes,{carta=123,tipo="destruir_selo",habilidade="Conhecimento",modificador=0,
                sucesso={{tipo="mover_marcador_para_ficha"},{tipo="espirito_ou_gastar_pista"}}})
        else
            if marc_f>=3 then
                local alvo=(ativas[128] and 128) or (ativas[129] and 129) or nil
                if alvo then novaReacao(r,123,"terceiro_marcador")("virar",{numero=alvo}) end
            end
            if pistas>=1 then
                table.insert(r.escolhas,{carta=123,id="sacrificio_123",modo="individual",opcoes={
                    {id="azul",custo="1 pista + 4 danos + 4 horrores",passos={{tipo="mover_marcador",cor="azul"}}},
                    {id="vermelho",custo="1 pista + 1 talento ou 2 feitiços",passos={{tipo="mover_marcador",cor="vermelho"}}},
                    {id="verde",custo="1 pista + itens valor>=5",passos={{tipo="mover_marcador",cor="verde"}}}
                }})
            end
        end
    end
    if ativas[124] then
        if mesa.lado_124=="back" then
            if perdicao>=9 then
                local p=novaReacao(r,124,"perdicao")
                p("acrescentar",{numero=125})
                p("arquivar",{numero=124})
            end
        elseif perdicao>=6 then
            novaReacao(r,124,"perdicao")("virar",{numero=124})
        end
    end
    if ativas[125] then
        if mesa.evento=="entrada_125" then
            local p=novaReacao(r,125,"entrada")
            if ativas[121] then
                p("perdicao_cenario",{quantidade=2})
                p("embaralhar_loja_reservados")
            end
            if ativas[122] then
                p("descartar_pistas_ficha",{quantidade=math.floor(pistas/2)})
                p("virar",{numero=122})
            end
            p("acrescentar",{numero=127,lado=ativas[130] and "face" or "back"})
            p("arquivar_se_ativas",{numeros={121,122,123}})
            p("acrescentar",{numero=126})
        end
        if perdicao>=13 then
            local p=novaReacao(r,125,"perdicao")
            p("virar",{numero=125})
            p("derrota")
        end
    end
    if ativas[126] then
        r.espaco_instavel="A Casa da Bruxa"
        if pistas126>=5 then
            local p=novaReacao(r,126,"pistas_126")
            p("virar",{numero=126})
            p("vitoria")
            p("devorar_no_espaco",{espaco="A Casa da Bruxa"})
        elseif mesa.espaco=="A Casa da Bruxa" then
            table.insert(r.acoes,{carta=126,tipo="prender_nyogtha",habilidade="Conhecimento",modificador=-1,
                custo_por_pista="1 dano + 1 horror"})
        end
    end
    if ativas[127] and mesa.lado_127=="back" and mesa.repositorio_vazio==true then
        local p=novaReacao(r,127,"repositorio_vazio")
        p("devolver_marcadores_brancos")
        p("arquivar",{numero=127})
    end
    for _,n in ipairs({128,129,130}) do
        if ativas[n] and mesa.evento=="entrada_"..n then
            local p=novaReacao(r,n,"entrada")
            if n==128 then
                p("aparecer_loja_reservados",{quantidade=2})
                p("embaralhar_loja_restantes")
                p("mito_acrescentar",{monstro=1,perdicao=1})
            elseif n==129 then
                p("embaralhar_loja_reservados",{quantidade=3})
            else
                p("devolver_monstros_loja_caixa")
                p("receber",{nome="Intendente da Ordem",card_id=90800})
            end
            if not ativas[125] then
                if n==130 then
                    p("distribuir_marcadores",{cores={"vermelho","vermelho","azul","azul","verde","verde"},
                        espacos={"Praça da Independência","Ilha Não Visitada","Cemitério",
                                 "Jardins de Bayfriar","Morro do Carrasco","Sociedade Histórica"}})
                    p("acrescentar",{numero=123,lado="back"})
                else
                    p("colocar_marcadores",{cores={"vermelho","azul","verde"},espaco="A Casa da Bruxa"})
                    p("acrescentar",{numero=123,lado="face"})
                end
            end
        end
    end
    return r
end

function M.obrigados(mesa)
    local ok,res=pcall(avaliarObrigados,mesa)
    if not ok then return nil,res end
    return res
end
