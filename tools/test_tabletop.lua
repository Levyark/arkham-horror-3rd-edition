-- Teste externo com Lua local. O arquivo gerado não depende de dofile.
local regras = dofile("private/biblioteca/tabletop.lua")
local az, ecos = "approach_of_azathoth", "echoes_of_the_deep"
local ids = regras.ids()
assert(#ids == 1352 and #regras.origem==64)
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
assert(total==13 and eventos==328 and multiplos==36 and erratas==11)
assert(#regras.instaveis("feast_for_umordhoth",39709)==2)
assert(#regras.instaveis("echoes_of_the_deep",1800)==2)
assert(regras.versao==11 and not regras.preparo("inexistente"))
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
assert(trechos==2103 and programas==252 and refs==267)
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
-- A base gerada por tools/gerar_base.py não traz mais o aviso falso da Wendy RE.
local manifesto = io.open("private/biblioteca/manifesto.json")
assert((regras.carta(712800).aviso==nil)==(manifesto~=nil))
if manifesto then manifesto:close() end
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
-- Testes universais do códice (#1-#165)
do
    assert(regras.regra_codice(1).scenario=="global")
    assert(regras.regra_codice(165).scenario=="key_and_the_gate")
    assert(not regras.regra_codice(166))
    local g=assert(regras.grafo_codice())
    local ng=0; for _ in pairs(g) do ng=ng+1 end
    assert(ng==14)
    assert(not regras.grafo_codice("inexistente"))
    assert(#regras.externos(10)>=4)
    assert(#regras.externos("ithaquas_children")>=4)
    assert(not regras.codice("inexistente",{}))
    assert(#assert(regras.codice("global",{evento={tipo="surto",espaco="Estação Ferroviária",vizinhanca="Zona Norte",perdicao_espaco=4}})).reacoes==1)
    assert(#assert(regras.codice("approach_of_azathoth",{codice={2,3},pistas=3,perdicao=3})).reacoes==2)
    assert(#assert(regras.codice("shots_in_the_dark",{codice={1,42,43},pistas=0,perdicao=2,evento="obannion_derrotado"})).escolhas==1)
    assert(assert(regras.codice("silence_of_tsathoggua",{codice={2,57},pistas=2,perdicao=4,marcadores=0,espaco="Prédio de Ciências"})).acoes[1].custo_minimo_pistas==1)
    assert(#assert(regras.codice("tyrants_of_ruin",{codice={61,64,65},pistas=0,perdicao=4,reliquias_coletivo=3})).escolhas[1].opcoes==2)
    assert(#assert(regras.codice("the_pale_lantern",{codice={2,76},pistas=2,perdicao=1,lado_76="back"})).escolhas==1)
    assert(assert(regras.codice("ithaquas_children",{codice={61,102},pistas=0,perdicao=10,ithaqua_em_jogo=true,iniciais=3})).epicos[105].vida==20)
    assert(#assert(regras.codice("dreams_of_rlyeh",{codice={1,113,117},pistas=0,perdicao=10,lado_113="back",lado_117="back"})).escolhas==1)
    assert(#assert(regras.codice("bound_to_serve",{codice={2,122},pistas=5,perdicao=2,evento="revelar_apelo",apelo_numero=134})).reacoes==1)
    assert(#assert(regras.codice("dead_cry_out",{codice={1,142},pistas=1,perdicao=5,evento="azul_para_ficha"})).reacoes==1)
    assert(assert(regras.codice("key_and_the_gate",{codice={2,153},pistas=0,perdicao=5})).reacoes[1].passos[3].espaco=="Cidade dos Gugs")
    for chave in pairs(cenarios) do
        assert(regras.grafo_codice(chave),chave)
    end
    print("Códice Universal OK",165,"cartas",14,"grafos")
end
-- Testes universais de habilidades e avisos (306 cartas)
do
    local resumo = regras.habilidades_resumo()
    assert(resumo.total_cartas == 306 and resumo.total_habilidades >= 370)
    assert(resumo.por_tipo.investigador == 36 and resumo.por_tipo["bem inicial"] == 107)
    assert(resumo.por_tipo.especial == 86 and resumo.por_tipo.item == 39)
    assert(resumo.por_tipo["feitiço"] == 18 and resumo.por_tipo.aliado == 20)
    local alvo_tipos = {investigador=true,["bem inicial"]=true,especial=true,item=true,["feitiço"]=true,aliado=true}
    local contadas = 0
    for _,id in ipairs(ids) do
        local c = regras.carta(id)
        if alvo_tipos[c.tipo] then
            local hc = assert(regras.habilidades_carta(id))
            assert(#hc.habilidades >= 1 and #hc.detalhes == #hc.habilidades)
            contadas = contadas + 1
        end
    end
    assert(contadas == 306)
    assert(not regras.habilidades_carta(999999))
    local falha = regras.habilidades_janela("ao_falhar_teste")
    assert(#falha >= 15)
    local av = assert(regras.avisos({
        investigador=700100,
        cartas={565006},
        evento={janela="ao_falhar_teste",dados_rolados=5,sucessos=0,falhou=true}
    }))
    assert(#av.disponiveis == 1 and av.disponiveis[1].id == "565006:rerrolar_um_dado")
    local at = assert(regras.ativar_habilidade("565006:rerrolar_um_dado",{
        cartas={565006},
        evento={janela="ao_falhar_teste",dados_rolados=5,sucessos=0,falhou=true}
    }))
    assert(at.ok == true and at.registrar_uso.escopo == "rodada")
    local bloq = assert(regras.ativar_habilidade("565006:rerrolar_um_dado",{
        cartas={565006},
        usos={rodada={["565006:rerrolar_um_dado"]=1}},
        evento={janela="ao_falhar_teste",dados_rolados=5,falhou=true}
    }))
    assert(bloq.ok == false and bloq.motivos[1] == "limite_atingido")
    assert(not regras.avisos({cartas={565006}}))
    assert(not regras.ativar_habilidade("999999:inexistente",{cartas={565006},evento={janela="acao"}}))
    -- Conferir cópia imutável
    local pe = regras.habilidades_carta(565006)
    pe.nome = "ALTERADO"
    assert(regras.habilidades_carta(565006).nome == "Pé de Coelho")
    print("Habilidades Universais OK",contadas,"cartas",resumo.total_habilidades,"habilidades",resumo.total_janelas,"janelas")
end
-- Testes universais do Bloco 1 (92 monstros, 22 condições, 47 manchetes)
do
    local mr = regras.mundo_resumo()
    assert(mr.total_cartas == 185 and mr.monstros == 92 and mr.condicoes == 22 and mr.manchetes == 47 and mr.rumores == 7 and mr.cenarios == 13)
    local nm, nc, nh = 0, 0, 0
    for _,id in ipairs(ids) do
        local c = regras.carta(id)
        if c.tipo == "monstro" then assert(regras.monstro(id)); nm = nm + 1
        elseif c.tipo == "condição" then assert(regras.condicao(id)); nc = nc + 1
        elseif c.tipo == "manchete" then assert(regras.manchete(id)); nh = nh + 1 end
    end
    assert(nm == 92 and nc == 22 and nh == 47)
    assert(regras.avaliar_monstro(23500,{acao="calcular_vida",iniciais=3}).vida_total == 5)
    assert(regras.avaliar_monstro(952900,{acao="ativar",preparado=true,engajado=true}).passos[1].horror == 0)
    assert(regras.avaliar_monstro(950900,{acao="evento",evento="ao_receber_dano_distancia"}).bloqueado == true)
    assert(regras.avaliar_condicao(589801,{evento="acerto_de_contas",dados={1}}).virar == "Face")
    assert(regras.avaliar_condicao(27800,{lado="Face",evento="acerto_de_contas",virada_nesta_fase=true}).descartar == false)
    assert(regras.avaliar_manchete(589910,{evento="acerto_de_contas",perdicoes_carta=2}).escolhas[2].passos[1].tipo == "explosao_de_portais")
    assert(not regras.monstro(999999) and not regras.condicao(999999) and not regras.manchete(999999))
    local sumo = regras.monstro(952900)
    sumo.dano = 99
    assert(regras.monstro(952900).dano == 1)
    print("Bloco 1 Universal OK",nm,"monstros",nc,"condições",nh,"manchetes")
end
-- Testes universais anti-spoiler do Bloco 2 (696 cartas / 2.088 seções)
do
    local er = regras.encontros_resumo()
    assert(er.total_cartas == 696 and er.total_secoes == 2088 and er.secoes_sanford == 7)
    assert(er.por_tipo.terror == 24 and er.por_tipo.anomalia == 74 and er.por_tipo.encontro == 270 and er.por_tipo.evento == 328)
    local proibidas = {desfechos=true, sucesso=true, falha=true, se_pagar=true, se_recusar=true, sempre_depois=true}
    local function semSpoiler(obj)
        if type(obj) ~= "table" then return end
        for k, v in pairs(obj) do
            assert(not proibidas[k], "Chave proibida vazada: " .. tostring(k))
            semSpoiler(v)
        end
    end
    local ncartas, nsecoes = 0, 0
    for _, id in ipairs(ids) do
        local c = regras.carta(id)
        if c.tipo == "terror" or c.tipo == "anomalia" or c.tipo == "encontro" or c.tipo == "evento" then
            ncartas = ncartas + 1
            local bot = assert(regras.encontro_bot(id))
            for _, sec in ipairs(bot.secoes) do
                local ctx
                if bot.modo == "espaço" then
                    ctx = {espaco=sec.rotulo}
                elseif bot.modo == "escolha" then
                    ctx = sec.indice == 1 and {espaco=bot.secoes[1].rotulo} or {espaco=bot.secoes[1].rotulo, escolha=sec.indice}
                else
                    ctx = {quantidade=sec.minimo}
                end
                local ab = assert(regras.abrir_encontro(id, ctx))
                semSpoiler(ab)
                nsecoes = nsecoes + 1
            end
        end
    end
    assert(ncartas == 696 and nsecoes == 2088)
    local det = assert(regras.detectar_baralho("Rua Residencial 2", {cartas_terror_anexadas=1, terrores_na_vizinhanca=3, pistas_na_vizinhanca=1}))
    assert(det.espaco == "Residencial" and det.baralho_principal.baralho == "As Ruas" and det.baralho_principal.pode_ser_evento == false)
    assert(assert(regras.detectar_baralho("Manicômio de Arkham", {engajado_monstro=true})).pode_ter_encontro == false)
    assert(assert(regras.detectar_baralho("Biblioteca Orne", {tem_anomalia=true, perdicao_no_espaco=2})).baralho_principal.baralho == "anomalia")
    local b35 = assert(regras.abrir_encontro(35200, {espaco="A Vedra Botica de Magia"}))
    assert(b35.interacao.tipo == "custo_opcional" and b35.passos_iniciais[1].tipo == "concentrar")
    -- 97500: inspecionar é opcional. O espólio fica fora da escolha.
    local gug = assert(regras.abrir_encontro(97500, {espaco="Cidade dos Gugs"}))
    assert(gug.interacao.tipo == "custo_opcional" and gug.interacao.recusa == "Não inspecionar")
    assert(#gug.passos_iniciais == 1 and gug.passos_iniciais[1].tipo == "espolio")
    local gsim = assert(regras.resolver_encontro(97500, {espaco="Cidade dos Gugs", pagou=true}))
    assert(#gsim.passos == 2 and gsim.passos[1].tipo == "dano" and gsim.passos[2].tipo == "receber_pista")
    local gnao = assert(regras.resolver_encontro(97500, {espaco="Cidade dos Gugs", pagou=false}))
    assert(gnao.ramo == "recusou" and #gnao.passos == 0)
    local r961 = assert(regras.resolver_encontro(961300, {espaco="Docas do Rio", sucessos=3}))
    assert(r961.ramo == "sucesso" and r961.passos[1].quantidade == 3 and r961.sempre_depois[1].nome == "Estivador")
    local r619 = assert(regras.resolver_encontro(61900, {espaco="Recife do Diabo", escolha=2, passou=true}))
    assert(r619.ramo == "sucesso" and r619.indice == 2)
    assert(assert(regras.abrir_encontro(40316, {espaco="A Vedra Botica de Magia"})).menciona_sanford == true)
    assert(not regras.abrir_encontro(999999, {espaco="Docas do Rio"}))
    assert(not regras.resolver_encontro(61900, {espaco="Recife do Diabo"}))
    local bt = assert(regras.encontro_bot(968500))
    bt.titulo = "ALTERADO"
    assert(regras.encontro_bot(968500).titulo == "Fartura Frenética")
    print("Bloco 2 Universal OK", ncartas, "cartas", nsecoes, "seções")
end
-- Testes universais do Orquestrador de Fluxo (Fase 1: 13 grafos, 2 modos, 4 fases)
do
    local orq = regras.orquestrador_resumo()
    assert(orq.total_cenarios == 13 and #orq.fases == 4 and #orq.modos == 3)
    local cm = assert(regras.modo_jogo_config("manual"))
    local cs = assert(regras.modo_jogo_config("semiautomatico"))
    local ca = assert(regras.modo_jogo_config("automatico"))
    assert(cm.automacao.codice_universal == false and cm.automacao.gatilhos_habilidades == false and cm.automacao.movimento_monstros == false)
    assert(cs.automacao.codice_universal == true and cs.automacao.gatilhos_habilidades == true and cs.automacao.movimento_monstros == false)
    assert(ca.automacao.movimento_monstros == true and ca.automacao.acoes_monstros == true)
    assert(not regras.modo_jogo_config("invalido"))

    local p = assert(regras.iniciar_partida("approach_of_azathoth", {modo="manual"}))
    assert(p.rodada == 1 and p.fase == "acoes" and p.automacao.movimento_monstros == false)

    local f2 = assert(regras.avancar_fase({fase="mito", rodada=1, modo="manual", investigadores={{id="p1", cartas={37100}}}}))
    assert(f2.fase == "acoes" and f2.rodada == 2 and f2.virou_rodada == true and f2.reset_usos_rodada == true)

    -- Cenário canônico: Pé de Coelho (565006) ao falhar teste com 5 dados
    local g = assert(regras.consultar_gatilhos({id="p1", cartas={565006}, evento={janela="ao_falhar_teste", dados_rolados=5, sucessos=0, falhou=true}}))
    assert(g.pausar_para_decisao == true and g.destaques_cartas[1] == 565006)
    local rg = assert(regras.resolver_gatilho("565006:rerrolar_um_dado", {cartas={565006}, evento={janela="ao_falhar_teste", dados_rolados=5, sucessos=0, falhou=true}}))
    assert(rg.ok == true and rg.registrar_uso.escopo == "rodada")

    -- BFS respeitando rotas de viagem do mesmo tipo conectadas entre si
    local rr = assert(regras.rota_mais_curta("ithaquas_children", "Estrada rural 1", "Estrada rural 3"))
    assert(rr.alcancavel == true and rr.distancia == 1)

    -- Fase monstros manual (v1.1) vs semiautomático vs automático
    local mm = assert(regras.planejar_fase_monstros({
        cenario="approach_of_azathoth", modo="manual",
        monstros={{id="m1", tts=23600, espaco="Gazeta de Arkham", preparado=true, engajado=false}},
        investigadores={{id="p1", espaco="Cemitério", cartas={565002}, recursos={dinheiro=5}}}
    }))
    assert(#mm.acoes_monstros == 0 and mm.execucao == "manual" and #mm.destaques_cartas == 0)
    local ms = assert(regras.planejar_fase_monstros({
        cenario="approach_of_azathoth", modo="semiautomatico",
        monstros={{id="m1", tts=23600, espaco="Gazeta de Arkham", preparado=true, engajado=false}},
        investigadores={{id="p1", espaco="Cemitério", cartas={565002}, recursos={dinheiro=5}}}
    }))
    assert(#ms.acoes_monstros == 0 and ms.execucao == "semiautomatico" and ms.destaques_cartas[1] == 565002)
    local ma = assert(regras.planejar_fase_monstros({
        cenario="approach_of_azathoth", modo="automatico",
        monstros={{id="m1", tts=23600, espaco="Gazeta de Arkham", preparado=true, engajado=false}},
        investigadores={{id="p1", espaco="Praça da Independência", recursos={dinheiro=8}}}
    }))
    assert(#ma.acoes_monstros >= 1 and ma.acoes_monstros[1].tipo == "mover")

    -- Encontro anti-spoiler + disparo automático de Pé de Coelho na falha
    local ab = assert(regras.planejar_encontro_jogador({id="p1", espaco="Docas do Rio", cartas={565006}}, {carta_tts=969700, quantidade=0}))
    assert(ab.estagio == "abertura_segura" and ab.encontro.desfechos == nil and ab.encontro.sucesso == nil)
    local rs = assert(regras.planejar_encontro_jogador({id="p1", espaco="Docas do Rio", cartas={565006}}, {carta_tts=969700, quantidade=0, confirmacao={passou=false, sucessos=0, dados_rolados=5}}))
    assert(rs.estagio == "resolvido" and rs.encontro.ramo == "falha" and rs.destaques_cartas[1] == 565006)

    -- Fichas do mito
    local mt = assert(regras.processar_ficha_mito({cenario="approach_of_azathoth", modo="automatico", investigadores={}}, {tipo="monstro", monstro_tts=23500, iniciais=3}))
    assert(mt.passos[2].vida_total == 5)
    local ac = assert(regras.processar_ficha_mito({cenario="feast_for_umordhoth", modo="automatico", investigadores={}}, {tipo="acerto_contas", mesa_acerto={descarte=false}}))
    assert(ac.passos[1].tipo == "acerto_cenario")

    -- Orquestrador v10: vitalidade, stats, códice por TTS, movimentos, ações e cálculo de teste
    local v700 = assert(regras.carta_vitalidade(700700))
    assert(v700.vida == 2 and v700.sanidade == 2 and v700.nao_descartavel == true)
    assert(not regras.carta_vitalidade(565006))
    local calv = assert(regras.investigador_stats(700500))
    assert(calv.vida == 6 and calv.sanidade == 6 and calv.concentracao == 2)
    local dex = assert(regras.investigador_stats(701300))
    assert(dex.concentracao_regra == "feiticos")
    local c13 = assert(regras.codice_por_tts(980300))
    assert(c13.numero == 13 and c13.externals[1].card_ids[1] == 952200 and c13.externals[1].engajado_investigador == true)
    local c14 = assert(regras.codice_por_tts(980200))
    assert(c14.numero == 14 and c14.externals[1].espaco_spawn == "Delegacia de Polícia")
    local mg = assert(regras.calcular_movimentos({cenario="approach_of_azathoth", origem="Estação Ferroviária", dinheiro=0, cartas={701000}, engajado=false, monstros_ativos={}}))
    assert(mg.legal == true and mg.alcance_gratis == 3 and #mg.destinos_legais > 0)
    local mbl = assert(regras.calcular_movimentos({cenario="approach_of_azathoth", origem="Estação Ferroviária", dinheiro=5, cartas={}, engajado=true, monstros_ativos={}}))
    assert(mbl.legal == false and #mbl.motivos_ilegais > 0)
    local ai = assert(regras.acoes_investigador({fase="acoes", investigador=700500, cartas={565708}, engajado=true, monstros_espaco=1, monstros_engajados_evadiveis=1, pistas=1, concentracoes=0, acoes_usadas={}}))
    assert(ai.limite_acoes == 3 and #ai.acoes_proprias >= 1 and ai.acoes_proprias[1].rotulo == "Amigo de Verdade")
    local ta = assert(regras.calcular_teste({id="p1", investigador=700500, cartas={991200, 705100}, concentracoes=1}, {acao="Atacar", monstro_tts=23500, monstro_exausto=true}))
    assert(ta.bonus_exausto == 0 and ta.dados_max > ta.dados_base and #ta.destaques_cartas >= 2)
    -- Regras oficiais 402, 406.4, 407, FAQ Gabriel e 431.6/491.2a
    local ad = assert(regras.acoes_investigador({fase="acoes", investigador=700900, cartas={701000}, espaco="Estação Ferroviária", engajado=false, monstros_espaco=0, monstros_adjacentes=0, monstros_engajados_evadiveis=0, pistas=0, perdicoes_espaco=0, dinheiro=4, concentracoes=3, acoes_usadas={}}))
    local by_n = {}
    for _, x in ipairs(ad.acoes_padrao) do by_n[x.nome] = x end
    assert(by_n["Analisar"].legal == true and #by_n["Analisar"].avisos_sem_efeito == 1)
    assert(by_n["Defender"].legal == true and #by_n["Defender"].avisos_sem_efeito == 1)
    assert(by_n["Concentrar"].legal == true and #by_n["Concentrar"].avisos_sem_efeito == 1)
    assert(#ad.acoes_cartas >= 1 and ad.acoes_cartas[1].tts == 701000 and ad.acoes_cartas[1].legal == true)
    local ad_mv = assert(regras.acoes_investigador({fase="acoes", investigador=700900, cartas={701000}, espaco="Estação Ferroviária", engajado=false, monstros_espaco=0, monstros_adjacentes=0, monstros_engajados_evadiveis=0, pistas=0, perdicoes_espaco=0, dinheiro=4, concentracoes=0, acoes_usadas={"Mover"}}))
    assert(#ad_mv.acoes_cartas >= 1 and ad_mv.acoes_cartas[1].tts == 701000 and ad_mv.acoes_cartas[1].legal == false)
    local tf_hit = assert(regras.calcular_teste({id="p1", investigador=700500, cartas={}, concentracoes_por_prof={["Força"]=1}}, {acao="Atacar", mod_monstro=0}))
    local tf_miss = assert(regras.calcular_teste({id="p1", investigador=700500, cartas={}, concentracoes_por_prof={["Conhecimento"]=1}}, {acao="Atacar", mod_monstro=0}))
    assert(tf_hit.bonus_concentracao == 1 and tf_hit.dados_base == tf_miss.dados_base + 1 and tf_miss.bonus_concentracao == 0)
    print("Orquestrador Universal OK", orq.total_cenarios, "grafos", #orq.modos, "modos", "v10")
end

-- Cobertura Total v11 (IR canônico, Códice por lado, Barramento de Eventos)
do
    local rc = assert(regras.resumo_cobertura_total())
    assert(rc.versao == 11 and rc.codice_cartas == 165 and rc.codice_lados == 330)
    assert(rc.janelas_conectadas == 64 and rc.efeitos_mapeados == 77 and rc.custos_mapeados == 25)
    assert(rc.passos_codice_lua_mapeados == 95 and rc.espreitadores_mapeados == 14)

    local i10 = assert(regras.inspecionar_carta_codice(10, "Back", {iniciais=4}))
    assert(i10.numero == 10 and #i10.confirmacoes_pendentes >= 1)
    local c10 = assert(regras.confirmar_passo_codice(10, "Back", {tipo="entrada_ou_virar"}, {iniciais=4}))
    assert(c10.ok and #c10.operacoes >= 8)

    local d_fc = assert(regras.despachar_evento({investigadores={{id="p1", cartas={701100}}}}, {tipo="gastar_concentracao"}))
    assert(#d_fc.habilidades_disponiveis == 1 and d_fc.habilidades_disponiveis[1].id == "701100:sanidade_por_concentracao")

    local d_bc = assert(regras.despachar_evento({investigadores={{id="p1", condicoes_ativas={{tts=589700, lado="Face"}}}}}, {tipo="ao_receber_condicao", condicao="Abençoado"}))
    assert(#d_bc.reacoes_condicoes == 1 and d_bc.reacoes_condicoes[1].descartar == true)

    local sp = assert(regras.planejar_spawn_monstro(952900, {cenario="feast_for_umordhoth", iniciais=3, espaco_maior_perdicao="Cemitério"}))
    assert(sp.espaco == "Cemitério" and sp.vida_total == 2)

    local enc = assert(regras.resolver_encontro_canonico({id="p1", espaco="Bar do Hibb", cartas={}}, {carta_tts=30200, confirmacao={passou=false, sucessos=0}}))
    assert(enc.estagio == "resolvido" and #enc.operacoes_canonicas >= 1 and enc.operacoes_canonicas[1].card_tts_pool ~= nil)
end
