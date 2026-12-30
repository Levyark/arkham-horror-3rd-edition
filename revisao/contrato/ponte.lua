-- Ponte de leitura. O módulo do jogo permanece intacto. Uma linha JSON por chamada.
local m = dofile("private/biblioteca/tabletop.lua")
local api = {
  pool = m.calcular_teste,
  event = m.despachar_evento,
  post = m.resolver_pos_teste,
  compile = m.compilar_habilidade
}
local function json(x)
  if type(x) == "string" then
    return '"' .. x:gsub('[%c"\\]', function(c)
      return ("\\u%04x"):format(c:byte())
    end) .. '"'
  end
  if type(x) == "number" or type(x) == "boolean" then return tostring(x) end
  assert(type(x)=="table")
  local items = {}
  if #x > 0 or not next(x) then
    for i,v in ipairs(x) do items[i] = json(v) end
    return "[" .. table.concat(items,",") .. "]"
  end
  for k,v in pairs(x) do
    items[#items+1] = json(tostring(k)) .. ":" .. json(v)
  end
  return "{" .. table.concat(items,",") .. "}"
end
return function(id, kind, a, b)
  local out, err = api[kind](a,b)
  assert(out,err)
  print(json({id=id, data=out}))
end
