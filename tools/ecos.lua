-- Ecos das Profundezas. Investigação e perdição são trilhas independentes.
local function cartasEcos(mesa,marcas)
    local ativas={}
    for _,n in ipairs(lista(mesa.codice,"cartas ativas")) do
        exigir(n==2 or n==29 or n==30 or n==31 or n==36 or n==37 or n==38,"Confira o códice de Ecos")
        exigir(not ativas[n],"Carta repetida")
        ativas[n]=true
    end
    local function tem(n) return ativas[n] and 1 or 0 end
    exigir(tem(30)+tem(37)+tem(38)==1,"Confira a progressão da perdição")
    exigir(tem(29)+tem(31)+tem(36)<=1,"Confira a progressão da investigação")
    exigir(not ativas[29] or marcas==0,"Marcador antes de investigar")
    exigir(not ativas[36] or not ativas[38],"Arquive #36 ao acrescentar #38")
    exigir(ativas[29] or ativas[31] or (marcas==4 and (ativas[36] or ativas[38])),"Falta a etapa da investigação")
    return ativas
end

-- As posições em reserva são conhecidas apenas como conjunto. A escolha
-- da próxima carta é aleatória e fica a cargo da mesa.
local function lacosEcos(mesa,r)
    local vistos,pendentes={},{}
    local function anexo(n)
        exigir(n==32 or n==33 or n==34 or n==35,"Carta de vínculo inválida")
        exigir(not vistos[n],"Vínculo em duas posições")
        vistos[n]=true
        return M.arquivo(n).anexo
    end
    for _,n in ipairs(lista(mesa.separadas,"cartas separadas")) do
        local a=anexo(n)
        table.insert(pendentes,{numero=n,bairro=a.bairro})
    end
    for _,n in ipairs(lista(mesa.anexadas,"cartas anexadas")) do
        r.anexos[n]=anexo(n)
    end
    exigir(#pendentes+#mesa.anexadas+mesa.marcadores==4,"Confira os quatro vínculos de R'lyeh")
    if mesa.espaco=="Observatório" and mesa.pistas>=2 and #pendentes>0 then
        table.insert(r.acoes,{carta=31,tipo="sortear_e_anexar",pistas_da_ficha=2,reserva=pendentes})
    end
end

local function testeEcos(n,habilidade,modificador,espolios)
    local passar={{tipo="virar",numero=n}}
    if n==36 then
        table.insert(passar,{tipo="vitoria"})
    else
        table.insert(passar,{tipo="marcador_na_ficha",quantidade=1})
        table.insert(passar,{tipo="arquivar",numero=n})
    end
    return {carta=n,tipo="teste_opcional",habilidade=habilidade,modificador=modificador,
        espolios_maximos=quantidade(espolios),dados_por_espolio=1,sucesso=passar,falha={}}
end

local function epicosEcos(mesa,r,ativas)
    local n=quantidade(mesa.iniciais)
    exigir(n>=1 and n<=6,"Confira a quantidade inicial de investigadores")
    exigir(type(mesa.servical_derrotado)=="boolean","Informe se o Serviçal foi derrotado")
    if not mesa.servical_derrotado then
        r.epicos[39]={numero=39,vida=4+2*n,ataque=-2,evasao=-1,dano=2,horror=2,enorme=true,espreitador=true}
    end
    if not ativas[38] then return end
    local vida=8+4*n-3*mesa.marcadores
    local dano=quantidade(mesa.dano_cthulhu)
    if dano>=vida or mesa.cthulhu_derrotado==true then
        -- 467.9 também é verificada se a vida cair pela colocação de marcador.
        local passo=novaReacao(r,38,"cthulhu_derrotado")
        passo("virar",{numero=38})
        passo("vitoria",{vida=vida,dano_sofrido=dano})
    else
        r.epicos[40]={numero=40,vida=vida,ataque=-3,evasao=-1,dano=3,horror=3,enorme=true,espreitador=true}
    end
    if mesa.perdicao>=13 then
        local passo=novaReacao(r,38,"perdicao")
        passo("virar",{numero=38})
        passo("derrota")
    end
end

local function avaliarEcos(mesa)
    exigir(type(mesa)=="table","Informe o estado da mesa")
    local marcas=quantidade(mesa.marcadores)
    exigir(marcas<=4,"Só existem quatro vínculos")
    local ativas=cartasEcos(mesa,marcas)
    local pistas,perdicao=quantidade(mesa.pistas),quantidade(mesa.perdicao)
    local r={acoes={},reacoes={},anexos={},epicos={}}
    if ativas[29] and pistas>=3 then
        local passo=novaReacao(r,29,"pistas")
        passo("virar",{numero=29})
        passo("acrescentar",{numero=31})
        passo("separar",{numeros={32,33,34,35}})
        passo("arquivar",{numero=29})
    end
    if ativas[31] then
        lacosEcos(mesa,r)
        if marcas==4 then
            local passo=novaReacao(r,31,"quatro_marcadores")
            passo("virar",{numero=31,efeito=ativas[38] and "Antes Tarde do que Nunca" or "Para as Docas do Rio!"})
            if not ativas[38] then passo("acrescentar",{numero=36}) end
            passo("arquivar",{numero=31})
        end
    elseif ativas[36] and mesa.espaco=="Docas do Rio" then
        table.insert(r.acoes,testeEcos(36,"Conhecimento",-2,mesa.espolios))
    end
    if ativas[30] and perdicao>=4 then
        local passo=novaReacao(r,30,"perdicao")
        passo("virar",{numero=30})
        passo("aparecer_epico",{numero=39,espaco="Ilha Não Visitada"})
        passo("acrescentar",{numero=37})
        passo("arquivar",{numero=30})
    end
    if ativas[37] and perdicao>=9 then
        local passo=novaReacao(r,37,"perdicao")
        passo("virar",{numero=37})
        if ativas[36] then passo("arquivar",{numero=36}) end
        passo("aparecer_epico",{numero=40,espaco="Docas do Rio"})
        passo("acrescentar",{numero=38})
        passo("arquivar",{numero=37})
    end
    if not ativas[30] then epicosEcos(mesa,r,ativas) end
    local e=mesa.evento
    if e then
        exigir(type(e)=="table","Evento inválido")
        if e.tipo=="apos_encontro" then
            exigir(base.vizinhancas[e.bairro],"Informe a vizinhança do encontro resolvido")
            for n,a in pairs(r.anexos) do
                if a.bairro==e.bairro then
                    local passo=novaReacao(r,n,"apos_encontro")
                    passo("teste_opcional",testeEcos(n,a.habilidade,a.modificador,mesa.espolios))
                end
            end
        elseif e.tipo=="ativacao" then
            exigir(r.epicos[e.numero] and type(e.preparado)=="boolean","Confira o épico e seu estado")
            if e.preparado then
                local passo=novaReacao(r,e.numero,"espreitador")
                passo("horror",{alvo="cada_investigador",quantidade=1})
            end
        else
            exigir(false,"Evento de Ecos desconhecido")
        end
    end
    return r
end

function M.ecos(mesa)
    local ok,resultado=pcall(avaliarEcos,mesa)
    if not ok then return nil,resultado end
    return resultado
end
