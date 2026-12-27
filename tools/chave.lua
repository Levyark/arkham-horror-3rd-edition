-- A Chave e o Portal (#150 a #165).
local function avaliarChave(mesa)
    exigir(type(mesa)=="table","Informe o estado de A Chave e o Portal")
    local ativas={}
    for _,n in ipairs(lista(mesa.codice,"cartas ativas")) do
        exigir(n==2 or (n>=150 and n<=165),"Carta alheia a A Chave e o Portal")
        exigir(not ativas[n],"Carta repetida")
        ativas[n]=true
    end
    local pistas,perdicao=quantidade(mesa.pistas),quantidade(mesa.perdicao)
    local pistas154=quantidade(mesa.pistas_154 or 0)
    local brancos=quantidade(mesa.brancos_ficha or 0)
    local r={reacoes={},acoes={},escolhas={}}
    if ativas[150] then
        if mesa.lado_150=="back" then
            if perdicao>=8 and not ativas[156] then
                novaReacao(r,150,"perdicao")("acrescentar",{numero=156})
            end
        elseif perdicao>=4 then
            novaReacao(r,150,"perdicao")("virar",{numero=150})
        end
    end
    if ativas[151] then
        if mesa.lado_151=="back" then
            local p=novaReacao(r,151,"ao_virar")
            p("colocar_cartas_vizinhancas",{numeros={161,162,163,164,165}})
            p("colocar_marcadores_centros",{cor="branco",quantidade=5})
            p("acrescentar",{numero=152})
            p("arquivar",{numero=151})
        elseif mesa.espaco=="A Inominável" then
            local custo=math.max(0,2-pistas)
            table.insert(r.acoes,{carta=151,tipo="encontrar_sanford",horror_custo=custo,
                sucesso={{tipo="virar",numero=151}}})
        end
    end
    if ativas[152] then
        if brancos>=1 and not ativas[157] and not ativas[160] then
            novaReacao(r,152,"um_antigo")("acrescentar",{numero=157})
        end
        if brancos>=3 and not ativas[153] and not ativas[154] then
            novaReacao(r,152,"tres_antigos")("acrescentar",{numero=153})
        end
        if brancos>=5 then
            local p=novaReacao(r,152,"cinco_antigos")
            p("virar",{numero=152})
            p("mito_substituir",{remover="perdicao",acrescentar="branco"})
            p("descartar_brancos_ficha")
            p("arquivar",{numero=152})
        end
    end
    if ativas[153] then
        if mesa.lado_153=="back" then
            if mesa.verde_revelado==true then
                local p=novaReacao(r,153,"chave_encontrada")
                p("acrescentar",{numero=154})
                p("descartar_marcadores_subterraneo")
                p("arquivar",{numero=153})
            elseif mesa.espaco_subterraneo==true then
                table.insert(r.acoes,{carta=153,tipo="revelar_marcador",
                    custo="2 danos ou 1 pista da ficha",vermelho="descartar",verde={acrescentar=154}})
            end
        else
            -- Convenção #153: tile físico O Mundo Subterrâneo (40baaa) confirma monstro em Cidade dos Gugs.
            local p=novaReacao(r,153,"entrada")
            p("adicionar_pecas",{pecas={"O Mundo Subterrâneo","Portal Decrépito"},conectado_a="Monte French"})
            p("perdicao_todos_espacos_subterraneo",{quantidade=1})
            p("aparecer_monstro",{espaco="Cidade dos Gugs"})
            p("remover_eventos_topo",{quantidade=4})
            p("mesclar_eventos_subterraneo",{embaralhar=2,descartar=2})
            p("virar",{numero=153})
        end
    end
    if ativas[154] then
        if mesa.evento=="entrada_154" and not ativas[155] then
            novaReacao(r,154,"entrada")("acrescentar",{numero=155})
        end
        if pistas154>=4 then
            local p=novaReacao(r,154,"pistas_154")
            p("descartar_pistas_carta",{numero=154,quantidade=pistas154})
            p("virar",{numero=154})
            p("vitoria",{vencedores="investigadores"})
        elseif mesa.no_instavel==true and pistas>=1 then
            table.insert(r.acoes,{carta=154,tipo="trancar_portal",habilidade="Conhecimento",modificador=-1,
                falha={{tipo="horror",quantidade=2}}})
        end
    end
    if ativas[155] then
        if pistas>=1 then
            table.insert(r.acoes,{carta=155,tipo="controlar_portal",pistas_da_ficha=1,
                efeito={{tipo="receber_pacto_obscuro",acumulativo=true}}})
        end
        if mesa.evento=="acerto_final" and quantidade(mesa.total_pactos or 0)>=4 then
            local p=novaReacao(r,155,"quatro_pactos")
            p("virar",{numero=155})
            p("vitoria",{vencedores="portadores_pacto_obscuro"})
        end
    end
    if ativas[156] and perdicao>=13 then
        local p=novaReacao(r,156,"perdicao")
        p("virar",{numero=156})
        p("derrota")
    end
    if ativas[157] then
        local inv=quantidade(mesa.iniciais or 1)
        if mesa.evento=="entrada_157" then
            novaReacao(r,157,"entrada")("entregar_ao_lider",{numero=inv<=3 and 158 or 159})
        end
        if mesa.investigador_derrotado==true then
            local p=novaReacao(r,157,"investigador_derrotado")
            p("virar",{numero=157})
            p("acrescentar",{numero=160,lado="aleatorio"})
            p("prender_ficha_sob_160")
            p("arquivar",{numero=157})
        end
    end
    if ativas[160] and mesa.evento=="acerto" and mesa.dado_160~=nil then
        local d=quantidade(mesa.dado_160)
        exigir(d>=1 and d<=6,"Dado de #160 inválido")
        local p=novaReacao(r,160,"acerto")
        if mesa.lado_160=="back" then
            if d==1 then p("perdicao_desgarrado",{quantidade=2})
            elseif d<=4 then p("dano_horror_proximo",{dano=1,horror=1})
            else p("descartar_proximo_opcao") end
        else
            if d<=3 then p("perdicao_desgarrado",{quantidade=2})
            elseif d<=5 then p("dano_horror_proximo",{dano=1,horror=1})
            else p("descartar_proximo_opcao") end
        end
        p("mover_desgarrado_instavel")
        p("virar",{numero=160})
    end
    if ativas[161] and mesa.espaco=="Delegacia de Polícia" then
        -- Convenção #161: imagem EN confirma escolha entre Determinação e Influência.
        table.insert(r.escolhas,{carta=161,id="teste_161_delegacia",modo="individual",opcoes={
            {id="determinacao",habilidade="Determinação",passos={{tipo="item_comum"}}},
            {id="influencia",habilidade="Influência",passos={{tipo="item_comum"}}}
        }})
    end
    return r
end

function M.chave(mesa)
    local ok,res=pcall(avaliarChave,mesa)
    if not ok then return nil,res end
    return res
end
