-- Recebe os mesmos estados de teste do piloto JS. Saída tabular, um registro por caso.
local m = dofile("private/biblioteca/tabletop.lua")
local function resumo(lista)
  local out = {}
  for _,h in ipairs(lista or {}) do
    local ops = {}
    for _,op in ipairs(h.efeitos_ops or {}) do
      ops[#ops+1] = table.concat({op.op,tostring(op.quantidade or ""),tostring(op.valor or ""),
        op.substitui_rerrolagem and "substitui" or ""},":")
    end
    out[#out+1] = h.id .. "=" .. table.concat(ops,",")
  end
  table.sort(out)
  return table.concat(out,";")
end
return function(tipo,e,r)
  if tipo=="dados" then
    local t=assert(m.calcular_teste(e,r))
    print(t.proficiencia,t.dados_base,t.dados_max)
  elseif tipo=="evento" then
    local t=assert(m.despachar_evento({investigadores={e}},r))
    print(resumo(t.habilidades_disponiveis))
  elseif tipo=="pos" then
    local t=assert(m.resolver_pos_teste(e,r))
    print(resumo(t.habilidades_pos_rolagem),tostring(t.tem_dado_falha),tostring(t.passou),#t.opcoes_rerrolagem)
  else error(tipo) end
end
