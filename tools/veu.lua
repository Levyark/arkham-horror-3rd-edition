-- Véu do Crepúsculo. A etapa é a carta que dirige a progressão do códice.
-- #21 vira junto de #20. #25 permanece após sair da Loja.
local function etapaVeu(codice)
    local ativas,etapa={}
    for _,n in ipairs(lista(codice,"cartas ativas")) do
        exigir(not ativas[n],"Carta repetida")
        ativas[n]=true
        if n~=2 and n~=21 and n~=25 then
            exigir(n==20 or n==22 or n==23 or n==24 or n==26 or n==27,"Carta alheia ao cenário")
            exigir(not etapa,"Etapas incompatíveis no códice")
            etapa=n
        end
    end
    exigir(ativas[21] and etapa,"Informe #21 e a etapa do códice")
    exigir(etapa==27 or (etapa==24 or etapa==26)==(ativas[25]==true),"Confira a presença de #25")
    return etapa,ativas[25]
end

local function mapaVeu(cicatrizes)
    local mapa={livres={},bairros={},ocupadas={},abertas=0,curadas=0}
    local zonas=base.cenarios.veil_of_twilight.mapa_inicial
    for _,bairro in ipairs(zonas) do mapa.bairros[bairro]=base.vizinhancas[bairro] end
    for _,c in ipairs(lista(cicatrizes,"cicatrizes")) do
        local espaco,curada=lerCicatriz(c)
        local bairro=base.locais[espaco]
        exigir(mapa.bairros[bairro],"Cicatriz fora do mapa")
        exigir(not mapa.ocupadas[bairro],"Mais de uma cicatriz na vizinhança")
        mapa.ocupadas[bairro]={espaco=espaco,curada=curada}
        if curada then mapa.curadas=mapa.curadas+1 else mapa.abertas=mapa.abertas+1 end
    end
    for _,bairro in ipairs(zonas) do
        if not mapa.ocupadas[bairro] then
            table.insert(mapa.livres,{bairro=bairro,espacos=copia(mapa.bairros[bairro])})
        end
    end
    return mapa
end

local function novaAnomalia(r,mapa,evento)
    local bairro=evento.bairro
    local locais=mapa.bairros[bairro]
    exigir(locais,"Anomalia fora do mapa")
    if mapa.ocupadas[bairro] then return end
    exigir(type(evento.perdicao)=="table","Falta a perdição por espaço da vizinhança")
    local maior,empate=-1,{}
    for _,espaco in ipairs(locais) do
        local n=evento.perdicao[espaco]
        if n==nil then n=0 end
        if quantidade(n)>maior then maior,empate=n,{} end
        if n==maior then table.insert(empate,espaco) end
    end
    local passo=novaReacao(r,21,"anomalia")
    passo("colocar_cicatriz",{escolher=empate})
end

local function acoesVeu(r,mapa,mesa,vazio)
    local bairro=base.locais[mesa.espaco]
    local marca=mapa.ocupadas[bairro]
    if marca and not marca.curada and marca.espaco==mesa.espaco and mesa.pistas>=2 then
        table.insert(r.acoes,{carta=21,tipo="curar_cicatriz",pistas_da_ficha=2,espaco=mesa.espaco})
    end
    if not vazio or not mapa.bairros[bairro] then return end
    local vistas,destinos={},{}
    for _,b in ipairs(lista(mesa.anomalias,"vizinhanças com anomalia")) do
        exigir(mapa.bairros[b] and not vistas[b],"Confira as vizinhanças com anomalia")
        vistas[b]=true
        for _,s in ipairs(mapa.bairros[b]) do table.insert(destinos,s) end
    end
    if not vistas[bairro] then return end
    exigir(mesa.descarte~=nil,"Informe o evento descartado ou false")
    local instaveis,motivo=M.instaveis("veil_of_twilight",mesa.descarte or nil)
    exigir(instaveis,motivo)
    table.insert(r.acoes,{carta=25,tipo="sondar_vazio",habilidade="Conhecimento",modificador=-1,
        sucesso={{tipo="mover",escolher=destinos}},
        falha={{tipo="mover",escolher=instaveis},{tipo="horror",quantidade=1}}})
end

local function servical(r,mapa,mesa,evento)
    local n=quantidade(mesa.iniciais)
    exigir(n>=1 and n<=6 and type(mesa.derrotado)=="boolean","Confira investigadores iniciais e estado do Serviçal")
    if mesa.derrotado then
        local passo=novaReacao(r,27,"epico_derrotado")
        passo("virar",{numero=27,efeito="Arkham Estigmatizada"})
        passo("vitoria")
        return
    end
    r.epico={numero=28,vida=2+2*n+3*mapa.abertas,ataque=0,evasao=0,dano=2,horror=2,espreitador=true}
    if not evento then return end
    if evento.tipo=="encontro" then
        exigir(type(evento.trecho)=="table" and evento.trecho.rotulo,"Informe apenas o trecho lido")
        if evento.trecho.menciona_sanford then
            local passo=novaReacao(r,27,"carl_sanford")
            passo("interromper_encontro")
            passo("mover_epico",{numero=28,alvo="investigador"})
            passo("engajar",{numero=28,alvo="investigador"})
            passo("dano_horror",{dano=r.epico.dano,horror=r.epico.horror})
        end
    elseif evento.tipo=="espreitador" or evento.tipo=="desengajar" then
        -- O local é o do monstro no primeiro caso e o do investigador no segundo.
        exigir(type(evento.espaco)=="string" and evento.espaco~="","Informe o espaço do efeito")
        local passo=novaReacao(r,28,evento.tipo)
        passo("perdicao",{espaco=evento.espaco,quantidade=1})
    end
end

local function avaliarVeu(mesa)
    exigir(type(mesa)=="table","Informe o estado da mesa")
    local etapa,vazio=etapaVeu(mesa.codice)
    local pistas,perdicao=quantidade(mesa.pistas),quantidade(mesa.perdicao)
    local mapa=mapaVeu(mesa.cicatrizes)
    local r={abertas=mapa.abertas,curadas=mapa.curadas,reacoes={},acoes={}}
    local evento=mesa.evento
    local function marcar(passo,n)
        passo("escolher_vizinhancas_distintas",{quantidade=n,opcoes=copia(mapa.livres),
            insuficientes=#mapa.livres<n,cicatrizes_por_vizinhanca=1})
    end
    local function verso26()
        return {{tipo="virar",numero=26,efeito="Como um Deus"},
                {tipo="aparecer_epico",numero=28,espaco="Sociedade Histórica"},
                {tipo="acrescentar",numero=27},{tipo="arquivar",numero=26}}
    end
    if evento then
        exigir(type(evento)=="table","Evento inválido")
        if evento.tipo=="anomalia" then novaAnomalia(r,mapa,evento)
        elseif evento.tipo=="acrescentar_26" then
            exigir(etapa==26,"#26 não está na frente do códice")
            marcar(novaReacao(r,26,"entrada"),2)
        else
            exigir(etapa==27 and (evento.tipo=="encontro" or evento.tipo=="espreitador"
                or evento.tipo=="desengajar"),"Evento incompatível com a etapa")
        end
    end
    if etapa==20 then
        exigir(mapa.curadas==0,"Só é possível curar após virar #21")
        if pistas+perdicao>=2 then
            local passo=novaReacao(r,20,"total_na_ficha")
            passo("virar",{numero=20})
            passo("virar",{numero=21})
            passo("adesao_individual",{receber="Pacto Obscuro",
                alguma={{tipo="acrescentar",numero=24},{tipo="acrescentar",numero=25}},
                nenhuma={{tipo="embaralhar_reservados",atributo="Loja"},
                    {tipo="acrescentar_ao_repositorio",monstro=1,explosao=1},{tipo="acrescentar",numero=22}}})
            passo("arquivar",{numero=20})
        end
        return r
    end
    if mesa.espaco then acoesVeu(r,mapa,mesa,vazio) end
    if (etapa==22 or etapa==24) and mapa.curadas>=1 then
        local passo=novaReacao(r,etapa,"primeira_cura")
        passo("virar",{numero=etapa})
        if etapa==22 then
            marcar(passo,2)
            passo("acrescentar",{numero=23})
        else
            passo("decisao_do_grupo",{permanecer={{tipo="acrescentar",numero=26,evento="acrescentar_26"}},
                                      trair=verso26()})
        end
        passo("arquivar",{numero=etapa})
    elseif (etapa==23 or etapa==26) and mapa.curadas>=3 then
        local passo=novaReacao(r,etapa,"tres_curas")
        passo("virar",{numero=etapa==23 and 23 or 25})
        passo("vitoria",{vencedores=etapa==23 and "investigadores" or "leais_a_loja"})
    elseif etapa==27 then
        servical(r,mapa,mesa,evento)
    end
    local limites={[22]=6,[23]=8,[24]=6,[26]=9,[27]=13}
    if perdicao>=limites[etapa] then
        local passo=novaReacao(r,etapa,"perdicao")
        if etapa~=26 then passo("virar",{numero=etapa}) end
        if etapa==27 then
            passo("derrota",{efeito="A Chave e o Portal"})
        else
            if etapa==22 or etapa==24 then marcar(passo,1) end
            for _,p in ipairs(verso26()) do passo(p.tipo,p) end
            if etapa~=26 then passo("arquivar",{numero=etapa}) end
        end
    end
    return r
end

function M.veu(mesa)
    local ok,resultado=pcall(avaliarVeu,mesa)
    if not ok then return nil,resultado end
    return resultado
end
