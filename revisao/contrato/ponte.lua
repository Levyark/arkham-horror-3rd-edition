-- Ponte de leitura. O módulo do jogo permanece intacto. Uma linha JSON por chamada.
local base_dir = os.getenv("AH_BASE_DIR")
if not base_dir or base_dir == "" then base_dir = "private/biblioteca" end
local caminho = base_dir .. "/tabletop.lua"
local m = dofile(caminho)
local api = {
  meta = function()
    local r = m.orquestrador_resumo and m.orquestrador_resumo() or {}
    return {
      base_dir = base_dir,
      caminho = caminho,
      origem = m.origem,
      versao = m.versao,
      projecao_acervo_versao = r.projecao_acervo_versao or 0,
      projecao_manipulacao_versao = r.projecao_manipulacao_versao or 0,
    }
  end,
  pool = m.calcular_teste,
  event = m.despachar_evento,
  post = m.resolver_pos_teste,
  compile = m.compilar_habilidade,
  manip = function(a, _)
    return m.aplicar_manipulacao_teste(a.estado_inv, a.estado_teste, a.acao)
  end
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
  local keys = {}
  for k in pairs(x) do keys[#keys+1] = k end
  table.sort(keys, function(a, b) return tostring(a) < tostring(b) end)
  for _, k in ipairs(keys) do
    items[#items+1] = json(tostring(k)) .. ":" .. json(x[k])
  end
  return "{" .. table.concat(items,",") .. "}"
end
return function(id, kind, a, b)
  local out, err = api[kind](a,b)
  assert(out,err)
  print(json({id=id, data=out}))
end
