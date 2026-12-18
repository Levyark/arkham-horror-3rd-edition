-- Banquete para Umôrdhoth. Consulta ao estado público entre resoluções.
-- Cada reação é independente. Depois de executar uma, consultar novamente.
local function avaliarBanquete(mesa)
    exigir(type(mesa)=="table","Informe o estado da ficha")
    local ativas = {}
    for _,n in ipairs(lista(mesa.codice,"cartas ativas")) do
        exigir(n==1 or n==10 or n==11 or n==12 or n==18,"Carta alheia ao códice deste cenário")
        exigir(not ativas[n],"Carta repetida")
        ativas[n]=true
    end
    exigir((ativas[10] or ativas[12]) and not (ativas[10] and ativas[12]),"Confira #10 e #12")
    exigir((ativas[11] or ativas[18]) and not (ativas[11] and ativas[18]),"Confira #11 e #18")
    exigir(not ativas[18] or ativas[12],"Resolva #10 antes de #18")
    local pistas,perdicao,marcas=quantidade(mesa.pistas),quantidade(mesa.perdicao),quantidade(mesa.marcadores)
    exigir(marcas<=6 and (ativas[12] or marcas==0),"Confira os marcadores de adoradores derrotados")
    local resultado={reacoes={}}
    local function gatilho(n,motivo)
        local passos={}
        table.insert(resultado.reacoes,{carta=n,motivo=motivo,passos=passos})
        return function(tipo,dados)
            local passo=dados or {}
            passo.tipo=tipo
            table.insert(passos,passo)
        end
    end
    local function versoDez(passo)
        passo("virar",{numero=10})
        passo("receber",{alvo="lider",nome="Lita Chantler"})
        passo("aparecer_reservado",{nome="Caçador Mascarado",engajado="lider"})
        for n=13,17 do
            local carta=base.cartas[base.arquivo[n]]
            local zona=base.locais[carta.trechos[1].rotulo]
            passo("embaralhar_no_topo",{numero=n,zona=zona,cartas_do_topo=2})
        end
        passo("marcador_oculto_por_vizinhanca")
        passo("acrescentar",{numero=12})
        passo("arquivar",{numero=10})
    end
    if ativas[10] and pistas>=3 then
        local passo=gatilho(10,"pistas")
        passo("descartar_pistas_da_ficha",{quantidade=pistas})
        versoDez(passo)
    end
    if ativas[11] and (perdicao>=8 or marcas>=5) then
        local passo=gatilho(11,marcas>=5 and "quinto_marcador" or "perdicao")
        passo("virar",{numero=11})
        -- A instrução de #11 começa diretamente no verso de #10.
        if ativas[10] then versoDez(passo) end
        passo("aparecer_epico",{numero=19,espaco="Morro do Carrasco"})
        passo("acrescentar",{numero=18})
        passo("arquivar",{numero=11})
    end
    if ativas[18] then
        local iniciais=quantidade(mesa.iniciais)
        exigir(iniciais>=1 and iniciais<=6,"Confira a quantidade inicial de investigadores")
        exigir(type(mesa.derrotado)=="boolean","Informe se o monstro épico foi derrotado")
        if mesa.derrotado then
            local passo=gatilho(12,"epico_derrotado")
            passo("virar",{numero=12})
            passo("vitoria")
        else
            resultado.epico={numero=19,vida=8+4*iniciais-2*marcas,movimento=1,ataque=-2,evasao=-1,
                dano=3,horror=3,enorme=true,cacador=true,pistas_para_dano_extra=pistas}
        end
        if perdicao>=15 then
            local passo=gatilho(18,"perdicao")
            passo("virar",{numero=18})
            passo("derrota")
        end
    end
    return resultado
end

function M.banquete(mesa)
    local ok,resultado=pcall(avaliarBanquete,mesa)
    if not ok then return nil,resultado end
    return resultado
end
