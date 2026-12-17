-- Teste externo com Lua local. O arquivo gerado não depende de dofile.
local regras = dofile("private/biblioteca/tabletop.lua")
local az, ecos = "approach_of_azathoth", "echoes_of_the_deep"
local ids = regras.ids()
assert(#ids == 1343 and #regras.origem==64)
local cenarios, eventos, multiplos, trechos, programas, erratas, refs = {}, 0, 0, 0, 0, 0, 0
for _,id in ipairs(ids) do
    local c = regras.carta(id)
    assert(c.id == id)
    if c.errata then erratas = erratas + 1 end
    if c.perdicao then
        local locais = assert(regras.instaveis(c.cenario,id))
        local s = assert(regras.cenario(c.cenario))
        assert(regras.instaveis(c.cenario)[1] == s.inicio)
        for _,n in ipairs(s.codice) do assert(regras.arquivo(n)) end
        cenarios[c.cenario] = true
        eventos = eventos + 1
        assert(#locais == #c.perdicao)
        if #locais > 1 then multiplos = multiplos + 1 end
        local visto = {}
        for i,marca in ipairs(c.perdicao) do
            assert(marca.espaco == locais[i] and marca.quantidade >= 1 and not visto[marca.espaco])
            visto[marca.espaco] = true
        end
    end
    for _,t in ipairs(c.trechos or {}) do
        trechos = trechos + 1
        local selecionado
        if c.modo == "escolha" then
            local inicio, opcoes = regras.trecho(id, c.trechos[1].rotulo)
            assert(inicio.indice == 1 and #opcoes == 2)
            selecionado = t.indice == 1 and inicio or opcoes[t.indice-1]
        else
            selecionado = assert(regras.trecho(id, t.rotulo, t.minimo))
            if t.minimo then
                assert(regras.trecho(id,nil,t.maximo or 50).indice == t.indice)
            end
        end
        assert(selecionado.indice == t.indice)
        if selecionado.programa then programas = programas + 1 end
    end
end
for numero=1,165 do
    local c = assert(regras.arquivo(numero))
    assert(c.numero == numero)
    for _,r in ipairs(c.referencias) do
        assert(regras.arquivo(r.alvo))
        refs = refs + 1
    end
end
local total = 0
for _ in pairs(cenarios) do total = total + 1 end
assert(total==13 and eventos==328 and multiplos==34 and erratas==11)
assert(trechos==2088 and programas==252 and refs==259)
assert(regras.arquivo(2).nome=="Anomalias" and regras.arquivo(3).nome=="Déjà Vu")
assert(regras.instaveis(az)[1] == "Estação Ferroviária")
assert(regras.instaveis(az,"1706")[1] == "Clube do Tique-Taque")
assert(#regras.instaveis(ecos,1700)==2 and #regras.instaveis(ecos,1702)==1)
assert(regras.carta(1702).perdicao[1].quantidade==2)
assert(not regras.instaveis(az,1702) and not regras.instaveis(az,0))
assert(not regras.instaveis(az,700100) and not regras.instaveis("outro"))
assert(not regras.trecho(960100,nil,-1) and not regras.trecho(960100,nil,1.5))
assert(not regras.trecho(960100,nil,4) and not regras.trecho(960100))
assert(not regras.trecho(61900,"Armazém") and not regras.trecho(963700,"Rua Verde 5"))
assert(regras.trecho(960800,nil,1).indice==2 and regras.trecho(970000,nil,6).indice==3)
assert(regras.trecho(964400,"Rua Arborizada 2").programa[1].op=="fruit")
assert(regras.trecho(964300,"Rua com Ponte 1").programa[1].op=="either")
assert(regras.carta(700100).errata:find("Observação: 2",1,true))
assert(regras.carta(712800).aviso)
assert(regras.carta(589927).programa[1].tiers[2][1].name=="aliados")
assert(not regras.carta(589906).programa)
local t = regras.trecho(963700,"Rua Residencial 1")
t.programa[1].half = false
assert(regras.trecho(963700,"Residencial").programa[1].half)
print("Lua OK",#ids,"cartas",total,"cenários",eventos,"eventos",refs,"referências",trechos,"trechos",programas,"programas")
