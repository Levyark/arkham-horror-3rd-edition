"""Índice de cartas de arquivo. Uma citação não equivale a uma ordem de execução."""
import re

# Agrupamento editorial. Um cenário também pode pedir cartas de outros grupos.
GROUPS = {
    1: (None,'Surto|Anomalias'),
    3: (40403,'Déjà Vu||Tempo Fragmentado|Local do Ritual|Uma Barreira Estranha||O Futuro'),
    10: (40401,'Carne Fresca|A Fome Subjacente|Rostos Falsos|Manicômio de Arkham|Bar do Hibb|Caverna Negra|Morro do Carrasco|Sociedade Histórica|O Banquete dos Ghouls|Umôrdhoth'),
    20: (40402,'O Limiar|Cicatrizes Duradouras|Nada de Alianças|Algum Progresso|Encontros no Crepúsculo|Sondando o Vazio|Sanford Desmascarado|De Costas para a Parede|Serviçal de Yog-Sothoth'),
    29: (40400,"As Estrelas Estão Alinhadas|Ecos das Profundezas|Cidade Perdida de R'lyeh|Ribeira|Centro|Zona Norte|Universidade do Miskatonic|Dentro da Fenda|R'lyeh Emergente|R'lyeh Emerge|Serviçal de R'lyeh|Cthulhu"),
    41: (27300,"Mais uma Faísca|A Gangue Sheldon|Os O’Bannions|Aliança Sheldon|Aliança Sheldon|Ponto de Vista|Descoberto!|Acerte-os com Tudo|Acabe com Eles|Quebrando Elos|À Flor da Pele|Sombra da Morte"),
    53: (27400,'Uma Cidade Adormecida|A Busca|Zona Norte|Cidade Alta|Ciência Alienígena|Arkham Devastada|A Primeira Mordida|Tsathoggua'),
    61: (None,'Terror'),
    62: (59500,"Pego no Pulo|Ouro Amaldiçoado|Encontrando a Fonte|Contra as Profundezas|Pai Dagon|Mãe Hidra|Diadema de Y'ha-nthlei|Ídolo Desgastado|Manto Desperto||Ato de Desespero||Pai Dagon|Mãe Hidra"),
    76: (59400,'Uma Cliente Desaparecida|Infiltração|Interrogatório|Funcionamento Interno|Encontrando o Rastro|Encontrando a Verdade|Roubando a Lanterna|Destruindo a Lanterna|A Perdida|Ameaça Crescente|Esperança em Declínio|Uma Tempestade se Abate||O Homem Exangue|A Lanterna Fria'),
    91: (59300,'O Lamento do Caçador|Amigo ou Inimigo?|Curvado à Vontade Dele|Encontrando o Coração|Magia Anulada|Purgando as Vítimas|Banindo Ithaqua|Selando Ithaqua|Derrotanto Ithaqua|Estilhaçando a Pedra|Protegendo o Vale|A Última Defesa|Inverno sem Fim|Wendigo|Ithaqua'),
    106: (59200,'A Canção do Caos|Melodia Enlouquecedora|O Culto é Revelado|Cortando o Mal pela Raiz|Pedindo Ajuda|Música sem Fim|Destruindo o Templo|Um Arauto Sombrio|Visões Devastadoras|Sacramento de Sangue|Uma Aliança Obscura||||'),
    121: (93200,'Epidemia de Pesadelos|Reunindo Evidências|Um Novo Acordo|Pavor Crescente|Nyogtha Desperta!|Vínculo Desesperado|Todos Juntos|Hostilidade Escancarada|Portas Fechadas|Pela Ordem|Apelo à Loja|Apelo à Loja|Apelo à Loja|Apelo à Loja'),
    135: (560000,'Um Caminho Mutável|Uma Onda de Sangue|Discípulos Obscuros|Um Herdeiro Sombrio|Um Panteão Estranho|Um Rito Sombrio|Libertem os Receptáculos|O Filactério|Reforcem o Selo|Enfim|Gug Mumificado|O Profeta de Mnar|Cidade dos Gugs|Cidade dos Gugs|Cidade dos Gugs'),
    150: (991400,'No Umbral|Possessão|Os Antigos Desaparecidos||Tranquem o Portal|Controlem o Portal|Bem no Limiar|Arranhando a Porta|Engodo do Torpor|Aquele do Além|Servo da Escuridão|Bar do Hibb|Jardins de Bayfriar|Docas do Rio|Caverna Negra|Morro do Carrasco'),
}
TITLES = {i:(sheet,t) for start,(sheet,line) in GROUPS.items() for i,t in enumerate(line.split('|'),start)}
assert list(TITLES)==list(range(1,166))
REPAIRS = {
    (95,'Back'):[('carta 9$', 'carta 98')],
    (121,'Back'):[('carta 12?', 'carta 122'),("cartas 131' a134", 'cartas 131 a 134')],
    (137,'Back'):[('Carta :138','carta 138')],
    (142,'Back'):[('carva 144','carta 144')],
}
REF = re.compile(r'cartas?\s+(\d{1,3}(?:(?:\s*[,—–-]\s*|\s+(?:e|ou|a)\s+)\d{1,3})*)(?!\d)',re.I)
def citations(number,side,text):
    flat = ' '.join(text.split())
    for bad,good in REPAIRS.get((number,side),[]):
        flat = flat.replace(bad,good)
    for hit in REF.finditer(flat):
        digits = [int(n) for n in re.findall(r'\d+',hit[1])]
        if len(digits)==2 and re.search(r'—|–|-| a ',hit[1]):
            digits = range(digits[0],digits[1]+1)
        for target in digits:
            if target not in TITLES:
                raise ValueError((number,hit[0]))
            yield dict(side=side, target=target, context=flat[max(hit.start()-65,0):hit.end()+60])

# Notas independentes do motor. Cada entrada identifica a janela e o alvo.
ECHO_TESTS = {
    32: ('Ribeira','Força'),
    33: ('Centro','Observação'),
    34: ('Zona Norte','Influência'),
    35: ('Universidade do Miskatonic','Determinação'),
}
NOTES = {
    1: ['Com 4 ou mais perdições em um espaço, remova 3 dali, ponha 1 em cada outro espaço da vizinhança e 1 na ficha do cenário.'],
    2: ['Com 3 em um espaço ou 5 no total da vizinhança, coloque a anomalia. Desvie novas perdições para o cenário.',
        'A anomalia substitui o encontro. Ao zerar a perdição da vizinhança, remova a anomalia.'],
    3: ['Com pelo menos 3 pistas na ficha, acrescente #4 e conserve #3. Com pelo menos 3 perdições, vire #3.',
        'Revele do fundo até um cultista, faça-o aparecer na rua mais próxima do líder e devolva o resto ao topo em ordem aleatória. Acrescente #5 e arquive #3.'],
    4: ['Embaralhe 1 azul, 1 vermelho e 3 brancos, ocultos. Distribua na Gazeta, Caverna Negra, Praça da Independência, Ilha Não Visitada e Lanchonete da Velma. Vire #4.',
        'Ação no local. Branco é descartado, azul traz #6, vermelho traz #7 no lado determinado pela barreira. Ao revelar os dois coloridos, retire os demais e arquive #4.'],
    5: ['Com 3 ou mais pistas na ficha e sem marcadores, acrescente #4. Com 7 ou mais perdições, acrescente #8 e #9 e arquive #5.',
        'A leitura do verso por instrução de #7 encerra o jogo com vitória.'],
    6: ['No azul, faça aparecer 2 cultistas revelados do fundo. Reponha os demais no topo em ordem aleatória.',
        'Ação no ritual. Remova 5 pistas da ficha para retirar o azul e virar #6. Mantenha a barreira destruída mesmo se #7 ainda não estiver no códice.'],
    7: ['Ao entrar em vigor a barreira, afaste em 1 espaço quem estiver no vermelho e impeça a entrada até a destruição.',
        'Sem barreira, a ação no epicentro permite retirar 3 pistas da ficha e ler o verso de #5.'],
    8: ['Adicione uma ficha de perdição e uma de explosão ao repositório. Revele os marcadores, mantenha só o vermelho. Sem marcador, coloque o vermelho aberto no espaço inicial. Arquive #4, #6 e #7 e vire #8.',
        'Ação no epicentro leva ao futuro. Cinco pistas sobre #8 levam à vitória do verso de #9. Treze ou mais perdições na ficha levam à derrota no mesmo verso.'],
    9: ['O futuro não tem adjacências. Perdição ali vai para a ficha de cenário. Em vez do encontro, sofra 2 horrores.',
        'Ação no futuro. Conhecimento −2, ao passar mova 1 pista da ficha para #8, independentemente da quantidade de sucessos.'],
    10: ['Ao atingir três pistas na ficha, descarte todas e vire. Se #11 mandar virar diretamente, o descarte da frente de #10 não faz parte dessa instrução.',
         'O líder recebe Lita Chantler e engaja o Caçador Mascarado separado. Embaralhe cada uma de #13–17 com o topo e a segunda carta da vizinhança correspondente. Um marcador oculto por vizinhança. Acrescente #12 e arquive #10.'],
    11: ['Com oito ou mais perdições na ficha, vire. O quinto marcador de #12 também pode mandar virar.',
         'Se #10 estiver no códice, vire e resolva primeiro. Faça aparecer #19 no Morro do Carrasco, acrescente #18 e arquive #11.'],
    12: ['Ao aparecer um adorador, remova o marcador da vizinhança dele. Ao derrotá-lo, devolva-o à caixa e ponha um marcador na ficha. Ao colocar o quinto, vire #11 se ainda estiver no códice.',
         'O verso encerra a partida com vitória dos investigadores.'],
    13: ['Depois do trecho local, Drew, o Homem-Lobo, aparece engajado com quem resolveu o encontro. Devolva #13 ao arquivo.'],
    14: ['Billy Cooper aparece na Delegacia de Polícia, inclusive quando o encontro ocorreu no Bar ou na Lanchonete. Devolva #14 ao arquivo.'],
    15: ['Herman Collins aparece no Cemitério depois da escolha ou do teste. Devolva #15 ao arquivo.'],
    16: ['Na Botica, examine três feitiços e pague $3 se quiser receber um. Os demais vão ao fundo. Em qualquer local, Ruth Turner aparece no Hospital de Sta. Maria. Devolva #16 ao arquivo.'],
    17: ['Alma Hill aparece na Sociedade Histórica independentemente do resultado do encontro. Devolva #17 ao arquivo.'],
    18: ['Cada marcador da ficha reduz a vida de Umôrdhoth em dois. Derrotá-lo manda virar #12. Com 15 ou mais perdições na ficha, vire #18 para a derrota dos investigadores.'],
    19: ['Enorme e Caçador, movimento um. Vida 8 mais quatro por investigador inicial, antes de aplicar #18. Enfrenta todos no espaço e não fica exausto. Ao atacar, o investigador pode gastar pistas da ficha de cenário para causar um dano extra por pista.'],
    20: ['Some pistas e perdições da ficha. Ao atingir dois, vire #20 e, antes da decisão, vire #21. Cada investigador pode receber um Pacto Obscuro para aderir à Loja.',
         'Com ao menos uma adesão, acrescente #24 e #25 uma vez. Sem adesão, misture os monstros da Loja ao baralho, acrescente Monstro e Explosão de portais ao repositório e ponha #22 no códice. Arquive #20 em ambos os casos.'],
    21: ['Após o aparecimento de uma anomalia, se a vizinhança não tiver cicatriz, coloque uma no espaço com mais perdições. Resolva o empate entre os espaços com a maior quantidade.',
         'Após virar #21, uma ação permite pagar duas pistas da ficha do cenário para virar a cicatriz do espaço atual. Curada, ela continua ocupando a vizinhança e não espalha perdição no acerto.'],
    22: ['Na primeira cura, escolha duas vizinhanças distintas sem cicatrizes abertas ou curadas. Coloque uma em qualquer espaço de cada uma e acrescente #23.',
         'Com seis ou mais perdições na ficha, coloque apenas uma cicatriz em vizinhança livre e leia diretamente o verso de #26. Arquive #22 em ambos os casos.'],
    23: ['Três cicatrizes curadas dão vitória aos investigadores. Com oito ou mais perdições na ficha, leia o verso de #26 e arquive #23.'],
    24: ['Na primeira cura, o grupo decide se permanece na Loja e acrescenta #26 ou se trai Sanford e lê diretamente o verso de #26.',
         'Com seis ou mais perdições na ficha, coloque uma cicatriz em vizinhança livre e leia o verso de #26. Arquive #24 ao terminar.'],
    25: ['Ação em vizinhança com anomalia. Teste Conhecimento −1. Sucesso permite escolher qualquer espaço em vizinhança com anomalia. Na falha, vá para o espaço instável e só então sofra um horror.',
         'Ao virar, vencem apenas os investigadores realmente leais à Loja. Ter um Pacto Obscuro não comprova lealdade.'],
    26: ['Ao acrescentar a frente, coloque uma cicatriz em cada uma de duas vizinhanças distintas sem cicatriz aberta ou curada. Com três curadas, vire #25. Com nove ou mais perdições na ficha, vire #26.',
         'Ler diretamente o verso pula a colocação da frente. Faça #28 aparecer na Sociedade Histórica, acrescente #27 e arquive #26.'],
    27: ['Se o trecho do encontro mencionar Carl Sanford, interrompa a leitura. O Serviçal vai ao seu espaço, engaja com você e causa dano e horror.',
         'Derrotar o Serviçal dá vitória aos investigadores. Com treze ou mais perdições na ficha, os investigadores perdem.'],
    28: ['Espreitador. Coloque uma perdição no espaço dele. Vida igual a dois mais dois por investigador inicial e três por cicatriz ainda aberta. Ataque e evasão sem modificador. Dois danos e dois horrores.',
         'Ao se desengajar do Serviçal, coloque uma perdição no espaço do investigador.'],
    29: ['Com três ou mais pistas na ficha, acrescente #31, separe #32 a #35 e arquive #29. A virada não consome pistas.'],
    30: ['Com quatro ou mais perdições, faça #39 aparecer na Ilha Não Visitada. Acrescente #37 e arquive #30. A investigação de #29 pode prosseguir.'],
    31: ['Ação no Observatório. Gaste duas pistas da ficha, sorteie uma das cartas separadas restantes e anexe ao baralho da vizinhança. Mantenha o texto visível.',
         'Ao chegar a quatro marcadores, acrescente #36 somente se #38 ainda não estiver no códice. Arquive #31 em ambos os casos.'],
    **{n:[f'Após resolver um encontro em {area}, se esta carta estiver anexada ao baralho da vizinhança, você pode testar {skill} −2. Cada espólio gasto dá um dado extra.',
          'Se passar, vire a carta, coloque um marcador na ficha e devolva a carta ao arquivo. Se falhar, ela permanece anexada.']
       for n,(area,skill) in ECHO_TESTS.items()},
    36: ['Ação nas Docas do Rio. Conhecimento −2, um dado extra por espólio gasto. Em caso de sucesso, vire a carta para a vitória dos investigadores.'],
    37: ['Com nove ou mais perdições, arquive #36 se estiver ativa. Faça #40 aparecer nas Docas do Rio, acrescente #38 e arquive #37. Não remova o Serviçal.'],
    38: ['Reduza a vida de Cthulhu em três por marcador da ficha, inclusive os colocados após a aparição. A derrota dele dá vitória aos investigadores. Treze ou mais perdições na ficha levam à derrota do grupo.'],
    39: ['Enorme, Espreitador. Vida quatro mais dois por investigador inicial. Ataque −2, evasão −1. Causa dois danos e dois horrores a cada engajado. Na ativação, cada investigador sofre um horror.'],
    40: ['Enorme, Espreitador. Vida oito mais quatro por investigador inicial antes de #38. Ataque −3, evasão −1. Causa três danos e três horrores a cada engajado. Na ativação, cada investigador sofre um horror.'],
    41: ['Some todas as fichas sobre a ficha do cenário. Com três ou mais, cada investigador sofre um dano ou um horror por perdição nela. Acrescente #51 e vire #41.',
         'No verso, cada Acerto coloca uma perdição por espaço com humanos. Com seis perdições na ficha, acrescente #52 e arquive #41.'],
    42: ['Sheldon começa agressiva. Após a morte de um O’Bannion, recusar a aliança mistura um O’Bannion separado ao baralho e obriga o líder a resolver uma ficha do mito.',
         'Aceitar mistura todos os O’Bannions separados, acrescenta uma ficha de Perdição ao repositório e concede Aleijador a um investigador escolhido. Coloque #44 e #45 com Aliança Sheldon para cima e arquive #42 e #43.'],
    43: ['O’Bannion começa agressiva. Após a morte de um Sheldon, recusar a aliança mistura um Sheldon separado ao baralho e obriga o líder a resolver uma ficha do mito.',
         'Aceitar mistura todos os Sheldons separados, acrescenta uma ficha de Monstro ao repositório e concede Limpador a um investigador escolhido. Coloque #44 e #45 com Aliança O’Bannion para cima e arquive #42 e #43.'],
    44: ['Na fortaleza aliada, um sucesso em Influência causa dois danos a um inimigo da gangue rival em qualquer espaço. Sheldon cautelosa paga $1. O’Bannion cautelosa permite concentrar uma proficiência.',
         'Cada O’Bannion derrotado na aliança Sheldon põe um dano na ficha. Quatro levam a #49. Cada Sheldon derrotado na aliança O’Bannion põe um horror na ficha. Quatro levam a #48. Remova as fichas correspondentes e arquive #44 e #45.'],
    45: ['A outra gangue está hostil. Ação na fortaleza hostil com Influência −1. Se passar, acrescente #46.',
         'No Acerto faça aparecer um monstro da gangue hostil, a menos que coloque uma perdição na fortaleza dela. O’Bannion fica em La Bella Luna e Sheldon nas Docas do Rio.'],
    46: ['Arquive #44 e #45. Misture todos os monstros separados. Ambas cautelosas. Sheldon derrotado coloca horror na ficha, O’Bannion coloca dano. Ação de Influência para descartar perdição ou humanos no próprio espaço até o número de sucessos. Descarte não conta como derrota.',
         'No Acerto, vire a carta. Um investigador testa Influência para retirar dano ou horror da ficha até o resultado. Igualdade limpa as fichas e retorna à frente. Desequilíbrio atinge cada investigador e aliado com um dano e um horror e limpa as fichas. Na primeira falha coloque um marcador branco e volte à frente. Se já houver um, acrescente #47 e arquive #46.'],
    47: ['Ambas hostis. Faça aparecer um Serviçal. Marcadores brancos na ficha são vítimas. Acrescente um por aliado ou investigador derrotado. Quatro ou mais dão derrota ao grupo. No Acerto, derrote o aliado do topo do baralho.'],
    48: ['O’Bannion amigável, Sheldon hostil. Remova os monstros O’Bannion e embaralhe o baralho. Coloque bases Sheldon nas ruas não arborizadas, com uma vida por investigador. Vencer todas dá vitória aos O’Bannions e aliados leais.',
         'No Acerto, cure todo o dano de Corben Bouchard se estiver em jogo. Caso contrário, faça-o aparecer.'],
    49: ['Sheldon amigável, O’Bannion hostil. Remova os monstros Sheldon e embaralhe o baralho. Fortaleza O’Bannion tem quatro de vida por investigador e ataque −1. Derrubá-la dá vitória aos Sheldons e aliados leais.',
         'No Acerto, se Siobhan Riley estiver em jogo, um investigador no espaço dela sofre um dano e um horror. Caso contrário, faça-a aparecer.'],
    50: ['Ação em fortaleza com Determinação −1. Se a gangue for amigável, some dois dados. Caso contrário, some um se for cautelosa ou se um recurso seu trouxer a gangue no título ou atributo. Os bônus não se acumulam.',
         'Transfira da ficha para a fortaleza local até uma pista por sucesso. A vitória dos investigadores exige quatro ou mais pistas em cada fortaleza.'],
    51: ['Com quatro pistas na ficha vire e acrescente uma ficha em branco ao repositório. Com seis ou mais, acrescente #50 e arquive #51. Não descarte as pistas na transição.'],
    52: ['Na entrada, acrescente uma ficha de Explosão de portais ao repositório. No Acerto, cada humano coloca uma perdição no próprio espaço e causa um horror a cada investigador e aliado da vizinhança. Dois humanos juntos geram dois efeitos.',
         'Com doze ou mais perdições na ficha, vire a carta para a derrota dos investigadores.'],
    53: ['Com duas ou mais perdições na ficha, vire. Faça uma Aberração aparecer na Caverna Negra e coloque um branco nela. Um monstro com esse marcador recebe Elite 1 adicional.',
         'Se um investigador no mesmo espaço derrotá-lo, passe a marca para a ficha. Com dois ou mais marcadores na ficha, acrescente #57. Com cinco ou mais perdições, acrescente #59 sem remover #53.'],
    54: ['Com duas ou mais pistas na ficha, vire. Embaralhe um marcador verde, um azul e um vermelho ocultos e distribua na Caverna Negra, Prédio de Ciências e Ilha Não Visitada.',
         'Ação no local para revelar. Descarte o vermelho. O verde vai à Zona Norte com #55 anexada ao baralho. O azul vai à Cidade Alta com #56 anexada. Após revelar verde e azul, descarte o que sobrou e arquive #54.'],
    55: ['Após um encontro na Zona Norte, teste opcional de Observação. Ao passar, gaste duas pistas da ficha para virar. Mova o verde para a ficha, confira o limiar de dois marcadores de #57 e arquive #55.'],
    56: ['Após um encontro na Cidade Alta, teste opcional de Determinação. Ao passar, gaste duas pistas da ficha para virar. Mova o azul para a ficha, confira o limiar de dois marcadores de #57 e arquive #56.'],
    57: ['Ação no Prédio de Ciências. Gastar pistas da ficha determina a quantidade de dados do teste. Ao passar, some um único marcador, independentemente dos sucessos. Com cinco marcadores, os investigadores vencem.'],
    58: ['Ao colocar perdição na ficha, se pôs um marcador nela neste turno, descarte a perdição. Caso contrário, mova Tsathoggua com os investigadores engajados um espaço em direção ao Morro do Carrasco.',
         'Ao sair de uma peça de vizinhança ou rua, devore a peça e os investigadores que ficaram nela e descarte fichas e monstros nela. Entrada na Cidade Alta é derrota. Derrotar Tsathoggua dá vitória.'],
    59: ['Remova a ponte entre Distrito Comercial e Universidade do Miskatonic. Cada monstro e investigador na ponte sofre dois danos e se move a um espaço adjacente. Retire uma ficha em branco do jogo e adicione uma de Explosão ao repositório.',
         'Com nove ou mais perdições na ficha, faça #60 aparecer na Botica de Curiosidades e sofrer dois danos por marcador na ficha. Faça uma Cria Disforme aparecer no Morro do Carrasco com um branco. Substitua outro branco do mito por Perdição. Zere a perdição da ficha, acrescente #58 e arquive #59.'],
    60: ['Elite 4, Enorme, Espreitador. Vida oito mais quatro por investigador inicial. Ativação devolve uma ficha de Explosão ao repositório. Ataque −3, evasão sem modificador. Dois danos e dois horrores.',
         'Após o ataque, fique atrasado a menos que sofra dois horrores extras.'],
    61: ['Com pelo menos 6 perdições na vizinhança, remova todas de um único espaço, acrescente 1 à ficha e espalhe terror.',
         'Antes do encontro, resolva um terror anexado aleatório. Ação com Influência para descartar 1 ficha ou carta de terror local por sucesso.'],
    134: ['O resultado com 5 ou com pelo menos 6 pistas descartadas também acrescenta #25, Sondando o Vazio para cima.'],
    155: ['Nesta rota podem coexistir pactos homônimos. Resolva este acerto por último. A condição de vitória do verso é individual e exige Pacto Obscuro.'],
}
