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
assert(regras.versao==3 and not regras.preparo("inexistente"))
local usados,ativos,reservados = {},0,0
for chave in pairs(cenarios) do
    local p = assert(regras.preparo(chave))
    local soma = 0
    for _,qtd in pairs(p.repositorio) do soma = soma + qtd end
    assert(soma==(chave=="dreams_of_rlyeh" and 12 or 14))
    for _,lote in ipairs({p.eventos,p.separados}) do
        for _,id in ipairs(lote) do
            assert(not usados[id] and regras.carta(id).cenario==chave)
            usados[id]=true
        end
    end
    ativos=ativos+#p.eventos
    reservados=reservados+#p.separados
    p.eventos[1]=false
    assert(regras.preparo(chave).eventos[1])
end
assert(ativos==308 and reservados==20)
assert(#regras.preparo("dreams_of_rlyeh").separados==16)
assert(#regras.preparo("key_and_the_gate").separados==4)
assert(regras.instaveis("tyrants_of_ruin")[1]=="Hospedaria Gilman")
assert(regras.preparo("ithaquas_children").perdicao.Centro==1)
assert(regras.preparo("ithaquas_children").perdicao["Zona Sul"]==1)
assert(#regras.preparo(az).conexoes==7 and #regras.preparo(az).pecas==2)
print("Preparação OK",ativos,"eventos iniciais",reservados,"separados")
assert(trechos==2103 and programas==252 and refs==259)
local planos = 0
for numero=13,17 do
    local arquivo = regras.arquivo(numero)
    for _,t in ipairs(arquivo.trechos) do
        local trecho = regras.trecho(arquivo.id,t.rotulo)
        assert(trecho.plano and not trecho.programa)
        local localidade,monstro,retorno = trecho.plano[1],trecho.plano[2],trecho.plano[3]
        assert(monstro.op=="spawnReserved" and monstro.engaged==(numero==13))
        assert(retorno.op=="archive" and retorno.number==numero)
        if numero==14 then assert(monstro.spot=="Delegacia de Polícia") end
        if t.rotulo=="A Vedra Botica de Magia" then
            assert(localidade.op=="look" and localidade.private and localidade.n==3)
            assert(localidade.choice.n==3 and localidade.remainder=="bottom")
        end
        planos = planos + 1
    end
end
assert(planos==15)
local estado={codice={1,10,11},pistas=2,perdicao=7,marcadores=0}
assert(#regras.banquete(estado).reacoes==0)
estado.perdicao=8
local passos = regras.banquete(estado).reacoes[1].passos
assert(passos[1].numero==11 and passos[2].numero==10)
assert(passos[3].nome=="Lita Chantler" and passos[4].engajado=="lider")
for _,passo in ipairs(passos) do assert(passo.tipo~="descartar_pistas_da_ficha") end
assert(passos[#passos-2].numero==19 and passos[#passos-2].espaco=="Morro do Carrasco")
assert(estado.pistas==2 and estado.codice[2]==10)
estado.pistas=4
local ambos=regras.banquete(estado).reacoes
assert(#ambos==2 and ambos[1].passos[1].quantidade==4)
local zonas={}
for _,etapa in ipairs(ambos[1].passos) do
    if etapa.tipo=="embaralhar_no_topo" then
        assert(not zonas[etapa.zona] and etapa.cartas_do_topo==2)
        zonas[etapa.zona]=etapa.numero
    end
end
assert(zonas.Centro==13 and zonas["Zona Leste"]==14 and zonas.Ribeira==15)
assert(zonas["Cidade Alta"]==16 and zonas["Zona Sul"]==17)
estado.codice={1,12,11}
estado.marcadores=5
estado.perdicao=4
passos = regras.banquete(estado).reacoes[1].passos
assert(passos[1].numero==11 and passos[2].numero==19)
estado.codice={1,12,18}
assert(not regras.banquete(estado))
estado.iniciais=3
estado.derrotado=false
assert(regras.banquete(estado).epico.vida==10 and regras.banquete(estado).epico.pistas_para_dano_extra==4)
estado.derrotado=true
assert(regras.banquete(estado).reacoes[1].passos[2].tipo=="vitoria")
estado.derrotado=false
estado.perdicao=15
assert(regras.banquete(estado).reacoes[1].passos[2].tipo=="derrota")
estado.marcadores=-1
assert(not regras.banquete(estado))
print("Banquete OK",planos,"encontros de arquivo")
do
    local chave="veil_of_twilight"
    local caverna,botica="Caverna Negra","A Vedra Botica de Magia"
    local primeira={espaco=caverna,curada=false}
    local v={codice=regras.cenario(chave).codice,pistas=1,perdicao=0,cicatrizes={primeira},espaco=caverna}
    local function consultar() return assert(regras.veu(v)) end
    local function passosDe(i) return consultar().reacoes[i or 1].passos end
    assert(#consultar().reacoes==0)
    v.perdicao=1
    local p=passosDe()
    assert(p[1].numero==20 and p[2].numero==21 and p[4].tipo=="arquivar")
    assert(p[3].alguma[2].numero==25 and p[3].nenhuma[2].explosao==1 and p[3].nenhuma[3].numero==22)
    v.evento={tipo="anomalia",bairro="Zona Sul",perdicao={["Pensão da Ma"]=2,["Igreja Sul"]=2,["Sociedade Histórica"]=1}}
    local empate=passosDe()[1].escolher
    assert(#empate==2 and empate[1]=="Pensão da Ma" and empate[2]=="Igreja Sul")
    v.evento.perdicao["Igreja Sul"]=3
    assert(#passosDe()[1].escolher==1 and passosDe()[1].escolher[1]=="Igreja Sul")
    v.codice={2,21,22}
    v.evento={tipo="anomalia",bairro="Ribeira"}
    assert(#consultar().reacoes==0 and #consultar().acoes==0)
    v.pistas=2
    assert(consultar().acoes[1].pistas_da_ficha==2 and v.pistas==2)
    primeira.curada=true
    assert(#consultar().acoes==0 and #consultar().reacoes==1)
    local livres=passosDe()[2]
    assert(livres.quantidade==2 and #livres.opcoes==4 and passosDe()[3].numero==23)
    for _,b in ipairs(livres.opcoes) do assert(b.bairro~="Ribeira") end
    livres.opcoes[1].espacos[1]="Alteração local"
    assert(passosDe()[2].opcoes[1].espacos[1]~="Alteração local")
    v.evento=nil
    v.perdicao=6
    assert(#consultar().reacoes==2 and passosDe(2)[2].quantidade==1 and passosDe(2)[4].numero==28)
    v.codice={2,21,24,25}
    v.anomalias={}
    assert(passosDe()[2].permanecer[1].evento=="acrescentar_26" and passosDe()[2].trair[2].numero==28)
    assert(passosDe(2)[2].quantidade==1 and passosDe(2)[4].espaco=="Sociedade Histórica")
    v.codice={2,21,25,26}
    v.evento={tipo="acrescentar_26"}
    assert(passosDe()[1].quantidade==2)
    v.evento=nil
    assert(#consultar().reacoes==0)
    v.anomalias={"Ribeira","Cidade Alta"}
    assert(not regras.veu(v))
    v.descarte=false
    local acao=consultar().acoes[1]
    assert(acao.carta==25 and acao.modificador==-1 and #acao.sucesso[1].escolher==6)
    assert(acao.falha[1].escolher[1]=="Pensão da Ma" and acao.falha[2].tipo=="horror")
    v.descarte=40317
    assert(consultar().acoes[1].falha[1].escolher[1]==botica)
    v.descarte=1706
    assert(not regras.veu(v))
    v.espaco=nil
    v.cicatrizes={primeira,{espaco=botica,curada=true},{espaco="Igreja Sul",curada=true},"Observatório"}
    v.perdicao=9
    assert(passosDe()[1].numero==25 and passosDe()[2].vencedores=="leais_a_loja")
    assert(passosDe(2)[1].numero==26 and passosDe(2)[2].numero==28)
    v.codice={2,21,23}
    v.perdicao=8
    assert(passosDe()[2].vencedores=="investigadores" and passosDe(2)[3].numero==28)
    v.codice={2,21,27}
    v.iniciais,v.derrotado=2,false
    assert(consultar().epico.vida==9 and consultar().curadas==3)
    local a=assert(regras.acerto(chave,v))
    assert(#a==1 and a[1].espaco=="Observatório")
    primeira.curada=false
    assert(consultar().epico.vida==12 and #regras.acerto(chave,v)==2)
    v.evento={tipo="encontro",trecho=regras.trecho(964400,"Rua Residencial 1")}
    assert(#consultar().reacoes==0)
    v.evento.trecho=regras.trecho(964400,"Rua com Ponte 1")
    p=passosDe()
    assert(p[1].tipo=="interromper_encontro" and p[2].tipo=="mover_epico" and p[3].tipo=="engajar")
    assert(p[4].dano==2 and p[4].horror==2)
    v.evento.trecho=regras.trecho(40317,botica)
    assert(passosDe()[1].tipo=="interromper_encontro")
    v.evento={tipo="desengajar",espaco=caverna}
    assert(passosDe()[1].espaco==caverna)
    v.evento={tipo="espreitador",espaco=botica}
    assert(passosDe()[1].espaco==botica)
    v.evento=nil
    v.perdicao=13
    assert(passosDe()[2].tipo=="derrota")
    v.derrotado=true
    assert(not consultar().epico and passosDe()[2].tipo=="vitoria" and #consultar().reacoes==2)
    table.insert(v.cicatrizes,"Cemitério")
    assert(not regras.veu(v))
    v.cicatrizes={primeira}
    v.codice={2,21,26}
    assert(not regras.veu(v))
    assert(not regras.acerto(chave,{cicatrizes={{espaco=caverna}}}))
    print("Véu OK", "cicatrizes, escolhas, Loja, Serviçal e desfechos")
end
do
    local m={codice={2,29,30},pistas=2,perdicao=3,marcadores=0}
    local function consultar() return assert(regras.ecos(m)) end
    local function passosDe(i) return consultar().reacoes[i or 1].passos end
    assert(#consultar().reacoes==0)
    m.pistas,m.perdicao=3,4
    assert(#consultar().reacoes==2 and passosDe()[2].numero==31 and #passosDe()[3].numeros==4)
    assert(passosDe(2)[2].espaco=="Ilha Não Visitada" and passosDe(2)[3].numero==37)
    m.codice={2,31,37}
    m.iniciais,m.servical_derrotado=2,false
    m.espaco,m.espolios="Observatório",3
    m.separadas,m.anexadas={32,33,34,35},{}
    local a=consultar().acoes[1]
    assert(a.pistas_da_ficha==2 and #a.reserva==4 and a.reserva[1].bairro=="Ribeira")
    assert(consultar().epicos[39].vida==8 and m.pistas==3)
    m.pistas=1
    assert(#consultar().acoes==0)
    m.pistas=2
    m.evento={tipo="apos_encontro",bairro="Centro"}
    assert(#consultar().reacoes==0)
    m.anexadas={33}
    assert(not regras.ecos(m))
    m.separadas,m.anexadas={},{32,33,34,35}
    assert(#consultar().acoes==0)
    for i,b in ipairs({"Ribeira","Centro","Zona Norte","Universidade do Miskatonic"}) do
        m.evento.bairro=b
        local t=passosDe()[1]
        assert(t.carta==31+i and t.habilidade==({"Força","Observação","Influência","Determinação"})[i])
        assert(t.modificador==-2 and t.espolios_maximos==3 and t.dados_por_espolio==1)
        assert(t.sucesso[2].tipo=="marcador_na_ficha" and t.sucesso[3].numero==31+i and #t.falha==0)
    end
    m.evento=nil
    m.marcadores,m.anexadas=4,{}
    assert(passosDe()[2].numero==36)
    m.codice={2,36,37}
    assert(#consultar().acoes==0)
    m.espaco="Docas do Rio"
    a=consultar().acoes[1]
    assert(a.habilidade=="Conhecimento" and a.modificador==-2 and a.sucesso[2].tipo=="vitoria")
    m.perdicao=9
    local p=passosDe()
    assert(p[2].numero==36 and p[3].numero==40 and p[3].espaco=="Docas do Rio" and p[4].numero==38)
    m.codice={2,36,38}
    assert(not regras.ecos(m))
    m.codice={2,31,38}
    m.dano_cthulhu=0
    assert(#passosDe()==2 and passosDe()[2].tipo=="arquivar" and passosDe()[2].numero==31)
    local epicos=consultar().epicos
    assert(epicos[40].vida==4 and epicos[39].vida==8)
    m.codice={2,38}
    for n=39,40 do
        m.evento={tipo="ativacao",numero=n,preparado=false}
        assert(#consultar().reacoes==0)
        m.evento.preparado=true
        assert(passosDe()[1].alvo=="cada_investigador" and passosDe()[1].quantidade==1)
    end
    m.evento=nil
    m.servical_derrotado=true
    assert(not consultar().epicos[39])
    m.dano_cthulhu=4
    assert(passosDe()[2].tipo=="vitoria")
    m.iniciais,m.dano_cthulhu=1,0
    assert(passosDe()[2].vida==0 and passosDe()[2].tipo=="vitoria")
    m.codice={2,31,38}
    m.marcadores,m.anexadas=3,{34}
    assert(consultar().epicos[40].vida==3)
    m.perdicao=13
    assert(passosDe()[2].tipo=="derrota")
    m.dano_cthulhu=3
    assert(#consultar().reacoes==2)
    print("Ecos OK","quatro anexos, duas rotas, épicos simultâneos e solo")
end
assert(regras.arquivo(2).nome=="Anomalias" and regras.arquivo(3).nome=="Déjà Vu")
assert(regras.instaveis(az)[1] == "Estação Ferroviária")
assert(regras.instaveis(az,"1706")[1] == "Clube do Tique-Taque")
local lanche = regras.trecho(39715,"Lanchonete da Velma").programa
assert(lanche[1].op=="clue" and lanche[2].cost=="Dinheiro" and lanche[2].n==5)
assert(regras.trecho(39610,"Manicômio de Arkham").programa[1]["then"][1].self)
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
assert(regras.carta(589802).lado_inicial=="Back" and regras.carta(51800).lado_inicial=="Back")
assert(regras.carta(589805).programa[1].kind=="destiny" and not regras.carta(51800).programa)
assert(regras.carta(589927).programa[1].tiers[2][1].name=="aliados")
assert(not regras.carta(589906).programa)
local t = regras.trecho(963700,"Rua Residencial 1")
t.programa[1].half = false
assert(regras.trecho(963700,"Residencial").programa[1].half)
print("Lua OK",#ids,"cartas",total,"cenários",eventos,"eventos",refs,"referências",trechos,"trechos",programas,"programas")
-- Acerto impresso nas fichas. Nenhum comando altera a mesa de entrada.
local contados={}
local function acerto(chave,mesa)
    local plano,erro = regras.acerto(chave,mesa)
    assert(plano,erro)
    contados[chave]=true
    return plano
end
local estacao = "Estação Ferroviária"
local rua = "Rua Arborizada 1"
local ruas = {[rua]={estacao,"Praça da Independência"}}
local function monstro(id,espaco,atributo)
    return {id=id,espaco=espaco,atributos={atributo}}
end
local g={ruas=ruas,monstros={monstro(1,estacao,"cultista"),monstro(2,estacao,"cultista"),
    monstro(3,rua,"cultista"),monstro(4,estacao,"humano")}}
local a=acerto(az,g)
assert(#a==3 and a[1].espaco==estacao and a[2].monstro==2 and #a[3].escolher==2)
a[3].escolher[1]="Alterado"
assert(g.ruas[rua][1]==estacao and not g.monstros[1].quantidade)
assert(not regras.acerto(az,{monstros=g.monstros}))
assert(not regras.acerto(az,{monstros={["1"]=g.monstros[1]}}))
assert(#acerto(az,{monstros={}})==0)
assert(#acerto("veil_of_twilight",{cicatrizes={estacao,estacao,"Pensão da Ma"}})==2)
assert(acerto("feast_for_umordhoth",{})[1].tipo=="perdicao_cenario")
local eco={investigadores={{id=0,espaco=estacao},{id=1,espaco="Observatório"}},perdicao={[estacao]=2}}
local h=acerto(ecos,eco)
assert(#h==1 and h[1].quantidade==2 and h[1].investigador==0)
local d=acerto("dreams_of_rlyeh",{investigadores={{id=1,espaco="Hospital de Sta. Maria"}}})
assert(d[1].tipo=="perdicao" and d[1].alternativa.tipo=="horror")
local lanterna={investigadores={{id=1,espaco="Docas do Rio",concentracao=1},
    {id=2,espaco="Docas do Rio",concentracao=0}},perdicao={["Docas do Rio"]=3}}
local l=acerto("the_pale_lantern",lanterna)
assert(#l==2 and l[1].quantidade==1 and l[1].alternativa.tipo=="descartar_concentracao" and not l[2].alternativa)
local cidades=acerto("ithaquas_children",{})
assert(#cidades==2 and #cidades[1].escolher==3 and #cidades[2].escolher==3)
assert(cidades[1].cidade=="Innsmouth" and cidades[2].cidade=="Kingsport")
local terror=acerto("tyrants_of_ruin",{ruas=ruas,monstros={
    monstro(1,estacao,"abissal"),monstro(2,"Gazeta de Arkham","abissal"),
    monstro(3,"Armazém","abissal"),monstro(4,rua,"abissal")}})
assert(#terror==2 and terror[1].vizinhanca=="Zona Norte" and terror[2].vizinhanca=="Ribeira")
assert(#acerto("shots_in_the_dark",{gangue_hostil=true})==0)
assert(acerto("shots_in_the_dark",{gangue_hostil=false})[1].atributo=="cultista")
assert(not regras.acerto("shots_in_the_dark",{}))
assert(#acerto("silence_of_tsathoggua",{pistas={["Zona Norte"]=1,Ribeira=1}})==0)
assert(#acerto("silence_of_tsathoggua",{pistas={["Zona Norte"]=2,Ribeira=3}})==1)
assert(acerto("bound_to_serve",{monstros={}})[1].atributo=="espírito")
assert(not regras.acerto("bound_to_serve",{}))
local espiritos=acerto("bound_to_serve",{monstros={monstro(1,"Armazém","espírito"),monstro(2,"Armazém","espírito")}})
assert(#espiritos==2 and espiritos[2].espaco=="Armazém")
local chave="key_and_the_gate"
local grupo={investigadores={{id=1,engajado=false,espaco="Docas do Rio"},{id=2,engajado=true,espaco="Docas do Rio"}}}
assert(not regras.acerto(chave,grupo))
grupo.descarte=false
local caminho=acerto(chave,grupo)
assert(#caminho==1 and caminho[1].passos==1 and caminho[1].alternativa.tipo=="horror")
assert(caminho[1].destinos[1]==regras.cenario(chave).inicio)
local mortos="dead_cry_out"
assert(not regras.acerto(mortos,{descarte=1706}))
local etapas=acerto(mortos,{descarte=false})
assert(#etapas==2 and etapas[1].tipo=="aliado_virado_para_baixo" and etapas[2].tipo=="aparecer_monstro")
assert(etapas[1].rua_mais_proxima_de[1]==estacao and etapas[2].escolher[1]==estacao)
for chave in pairs(cenarios) do assert(contados[chave],chave) end
print("Acertos de Contas OK",total,"cenários")
