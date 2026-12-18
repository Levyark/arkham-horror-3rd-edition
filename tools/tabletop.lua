-- Módulo para consulta local. As únicas entradas são os argumentos de cada chamada.
local base = {} -- DADOS
local M = {versao=base.versao, origem=base.origem}

local function copia(t)
    if type(t) ~= "table" then return t end
    local r = {}
    for k,v in pairs(t) do r[k] = copia(v) end
    return r
end

function M.ids()
    local ids = {}
    for id in pairs(base.cartas) do ids[#ids+1] = id end
    table.sort(ids)
    return ids
end

function M.carta(id)
    return copia(base.cartas[tonumber(id)])
end

function M.cenario(chave)
    return copia(base.cenarios[chave])
end

-- Composição da preparação impressa. Não é uma ordem de compra.
function M.preparo(chave)
    local c = base.cenarios[chave]
    if not c then return nil, "Cenário desconhecido" end
    return copia(c.preparo)
end

function M.arquivo(numero)
    return M.carta(base.arquivo[tonumber(numero)])
end

function M.instaveis(chave, descarte)
    local cenario = base.cenarios[chave]
    if not cenario then return nil, "Cenário desconhecido" end
    if descarte == nil then return {cenario.inicio} end
    local carta = base.cartas[tonumber(descarte)]
    if not carta or not carta.perdicao then return nil, "Descarte de evento inválido" end
    if carta.cenario ~= chave then return nil, "Evento de outro cenário" end
    local locais = {}
    for i,marca in ipairs(carta.perdicao) do locais[i] = marca.espaco end
    return locais
end

local ruas = {Residencial="Residencial", ["com Ponte"]="Ponte", Arborizada="Arborizada"}

-- Em encontros de escolha, o primeiro trecho é a introdução. Devolver as duas
-- opções separadamente impede que um chamador trate as três como uma sequência.
function M.trecho(id, espaco, quantidade)
    local carta = base.cartas[tonumber(id)]
    if not carta or not carta.trechos then return nil, "Carta sem trechos" end
    if carta.modo == "escolha" then
        if carta.trechos[1].rotulo ~= espaco then return nil, "Espaço incorreto" end
        return copia(carta.trechos[1]), copia({carta.trechos[2], carta.trechos[3]})
    end
    if carta.modo == "espaço" then
        if carta.nome == "As Ruas" and type(espaco) == "string" then
            espaco = ruas[espaco:match("^Rua (.-) %d+$")] or espaco
        end
        for _,t in ipairs(carta.trechos) do
            if espaco == t.rotulo then return copia(t) end
        end
        return nil, "Espaço incorreto"
    end
    if type(quantidade) ~= "number" or quantidade < 0 or quantidade % 1 ~= 0 then
        return nil, "Informe a quantidade de "..carta.modo
    end
    for _,t in ipairs(carta.trechos) do
        if quantidade >= t.minimo and (not t.maximo or quantidade <= t.maximo) then
            return copia(t)
        end
    end
    return nil, "Quantidade fora das faixas impressas"
end

-- ACERTOS
-- Cada reação tem uma sequência de passos. O chamador decide entre
-- reações simultâneas e atualiza o estado antes da próxima consulta.
local function novaReacao(resultado,n,motivo)
    local passos={}
    table.insert(resultado.reacoes,{carta=n,motivo=motivo,passos=passos})
    return function(tipo,dados)
        local passo=dados or {}
        passo.tipo=tipo
        table.insert(passos,passo)
    end
end

-- BANQUETE
-- VEU
-- ECOS
return M
