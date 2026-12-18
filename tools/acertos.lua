-- Inserido no módulo de consulta por tabletop.py. Um plano contém instruções
-- pendentes. Quem joga resolve custos, empates, substituições e reações.
local function exigir(condicao, motivo)
    if not condicao then error(motivo, 0) end
end

local function lista(t, campo)
    exigir(type(t)=="table", "Falta a lista de "..campo)
    local n = 0
    for i in pairs(t) do
        exigir(type(i)=="number" and i>=1 and i%1==0, "Lista inválida de "..campo)
        n = n+1
    end
    for i=1,n do exigir(t[i]~=nil, "Lista incompleta de "..campo) end
    return t
end

local function quantidade(n)
    exigir(type(n)=="number" and n>=0 and n%1==0, "Contagem inválida")
    return n
end

-- Nomes simples continuam representando cicatrizes abertas nas mesas antigas.
local function lerCicatriz(c)
    if type(c)=="string" then return c,false end
    exigir(type(c)=="table" and type(c.espaco)=="string" and type(c.curada)=="boolean",
           "Informe o espaço e se a cicatriz está curada")
    return c.espaco,c.curada
end

local function planejar(chave, mesa)
    local ficha = base.cenarios[chave]
    exigir(ficha, "Cenário desconhecido")
    exigir(type(mesa)=="table", "Informe os dados públicos da mesa")
    local plano = {}
    local function propor(t) plano[#plano+1] = t end

    -- O mapa pode ter mudado desde a preparação. Somente a mesa informa
    -- os vizinhos atuais de uma rua e as cartas que estão em jogo.
    local function perdicao(espaco)
        if base.locais[espaco] then return {tipo="perdicao", espaco=espaco, quantidade=1} end
        local ruasAtuais = mesa.ruas or {}
        exigir(type(ruasAtuais)=="table" and type(espaco)=="string" and ruasAtuais[espaco],
               "Espaço desconhecido ou rua sem adjacências")
        local opcoes = lista(ruasAtuais[espaco], "espaços adjacentes")
        exigir(#opcoes>0, "Rua sem destino")
        for _,alvo in ipairs(opcoes) do exigir(base.locais[alvo], "Destino fora de vizinhança") end
        return {tipo="perdicao", rua=espaco, escolher=copia(opcoes), quantidade=1}
    end
    local function instaveis()
        exigir(mesa.descarte~=nil, "Informe o topo ou false para descarte vazio")
        local topo = mesa.descarte
        if topo==false then topo=nil end
        local locais, motivo = M.instaveis(chave, topo)
        exigir(locais, motivo)
        return locais
    end
    local function naFicha() propor({tipo="perdicao_cenario", quantidade=1}) end
    if chave=="feast_for_umordhoth" then
        naFicha()
    elseif chave=="silence_of_tsathoggua" then
        exigir(type(mesa.pistas)=="table", "Faltam pistas por vizinhança")
        local aplicar = false
        for bairro,n in pairs(mesa.pistas) do
            exigir(base.vizinhancas[bairro], "Vizinhança desconhecida")
            if quantidade(n)>=2 then aplicar=true end
        end
        if aplicar then naFicha() end
    elseif chave=="shots_in_the_dark" then
        exigir(type(mesa.gangue_hostil)=="boolean", "Informe se há alguma gangue hostil")
        if not mesa.gangue_hostil then propor({tipo="aparecer_monstro", atributo="cultista"}) end
    elseif chave=="veil_of_twilight" then
        local vistos = {}
        for _,c in ipairs(lista(mesa.cicatrizes,"cicatrizes")) do
            local espaco,curada=lerCicatriz(c)
            exigir(base.locais[espaco],"Cicatriz fora de uma vizinhança")
            exigir(vistos[espaco]==nil or vistos[espaco]==curada,"Estado contraditório da cicatriz")
            if not curada and vistos[espaco]==nil then propor(perdicao(espaco)) end
            vistos[espaco]=curada
        end
    elseif chave=="ithaquas_children" then
        for _,cidade in ipairs({"Innsmouth","Kingsport"}) do
            local opcoes = {}
            for _,bairro in ipairs(ficha.mapa_inicial) do
                if bairro:find(cidade,1,true) then
                    for _,s in ipairs(base.vizinhancas[bairro]) do opcoes[#opcoes+1]=s end
                end
            end
            exigir(#opcoes>0,"Sem espaços para "..cidade)
            propor({tipo="perdicao", cidade=cidade, escolher=opcoes, quantidade=1})
        end
    elseif chave=="dead_cry_out" then
        local locais=instaveis()
        propor({tipo="aliado_virado_para_baixo", rua_mais_proxima_de=locais})
        propor({tipo="aparecer_monstro", escolher=copia(locais)})
    elseif chave=="approach_of_azathoth" or chave=="bound_to_serve" or chave=="tyrants_of_ruin" then
        local atributo=({approach_of_azathoth="cultista",bound_to_serve="espírito",tyrants_of_ruin="abissal"})[chave]
        local vistos={}
        for _,m in ipairs(lista(mesa.monstros,"monstros")) do
            exigir(type(m)=="table" and type(m.espaco)=="string", "Falta o espaço do monstro")
            local aplica=false
            for _,a in ipairs(lista(m.atributos,"atributos do monstro")) do
                exigir(type(a)=="string", "Atributo de monstro inválido")
                if a==atributo then aplica=true end
            end
            if aplica then
                if atributo=="abissal" then
                    local bairro=base.locais[m.espaco]
                    exigir(bairro or (mesa.ruas and mesa.ruas[m.espaco]), "Espaço de abissal desconhecido")
                    if bairro and not vistos[bairro] then
                        propor({tipo="espalhar_terror", vizinhanca=bairro})
                        vistos[bairro]=true
                    end
                else
                    local t=perdicao(m.espaco)
                    t.monstro=m.id
                    propor(t)
                end
            end
        end
        if atributo=="espírito" and #plano==0 then
            propor({tipo="aparecer_monstro", atributo=atributo})
        end
    elseif chave=="echoes_of_the_deep" or chave=="the_pale_lantern"
        or chave=="dreams_of_rlyeh" or chave=="key_and_the_gate" then
        local vistos={}
        for _,p in ipairs(lista(mesa.investigadores,"investigadores ativos")) do
            exigir(type(p)=="table" and (type(p.id)=="string" or type(p.id)=="number")
                and type(p.espaco)=="string" and not vistos[p.id], "Investigador inválido ou repetido")
            vistos[p.id]=true
            local horror={tipo="horror", quantidade=1, investigador=p.id}
            if chave=="dreams_of_rlyeh" then
                local t=perdicao(p.espaco)
                t.investigador=p.id
                t.alternativa=horror
                propor(t)
            elseif chave=="key_and_the_gate" then
                exigir(type(p.engajado)=="boolean","Falta o estado de engajamento")
                if not p.engajado then
                    propor({tipo="mover_em_direcao", investigador=p.id, destinos=instaveis(),
                            passos=1, alternativa=horror})
                end
            else
                exigir(type(mesa.perdicao)=="table","Falta a perdição por espaço")
                local n=mesa.perdicao[p.espaco]
                if n==nil then n=0 end
                if quantidade(n)>0 then
                    if chave=="echoes_of_the_deep" then
                        horror.quantidade=n
                    elseif quantidade(p.concentracao)>0 then
                        horror.alternativa={tipo="descartar_concentracao", quantidade=1, investigador=p.id}
                    end
                    propor(horror)
                end
            end
        end
    else
        error("Acerto de Contas ainda sem plano",0)
    end
    return plano
end

function M.acerto(chave, mesa)
    local ok, resultado = pcall(planejar,chave,mesa)
    if not ok then return nil, resultado end
    return resultado
end
