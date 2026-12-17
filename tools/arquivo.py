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
    61: ['Com pelo menos 6 perdições na vizinhança, remova todas de um único espaço, acrescente 1 à ficha e espalhe terror.',
         'Antes do encontro, resolva um terror anexado aleatório. Ação com Influência para descartar 1 ficha ou carta de terror local por sucesso.'],
    134: ['O resultado com 5 ou com pelo menos 6 pistas descartadas também acrescenta #25, Sondando o Vazio para cima.'],
    155: ['Nesta rota podem coexistir pactos homônimos. Resolva este acerto por último. A condição de vitória do verso é individual e exige Pacto Obscuro.'],
}
