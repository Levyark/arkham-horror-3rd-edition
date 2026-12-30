# Revisão bilíngue de Arkham Horror 3ª edição

Esta camada documental serve à futura integração Web, Tabletop e bot. Nenhum consumidor do jogo a carrega. Ela não altera traduções, regras compiladas, saves nem decisões da partida.

## Como consultar

- [Fontes](fontes.json) identifica a edição, a origem disponível e o SHA-256. O PDF EN tem data impressa de 18/09/2020. A edição brasileira é de 12/03/2019. Não inferir revisão pelo ano no endereço.
- [Regras](regras.tsv) agrupa as duas FAQs por efeito, inclusive os tópicos comuns. As colunas de referência indicam página da FAQ e seção citada. Uma célula PT vazia significa ausente nesta FAQ brasileira. A regra ainda pode constar no manual, na carta, no mod ou no motor. Os critérios são sínteses em português.
- [Lotes](lotes.tsv) contém um parecer por lote. Pesquise a âncora dentro do respectivo título no [histórico](../../PROGRESS.md). No JSON, linhas relativas começam em zero no título. A classificação é do lote, pelo vínculo mais forte. **Direto** identifica instrução aplicável. **Controle** identifica caso limítrofe ou teste negativo. **Sem** indica questão de nomes sem decisão correspondente. As linhas selecionam exemplos de impacto e não enumeram todas as cartas de cada lote.
- [Termos](termos.tsv) separa o identificador neutro dos rótulos. Os rótulos operacionais são propostas para os adaptadores. Por exemplo, `action.move` consome a ação e `effect.move` só expressa deslocamento. Não inverter o dicionário pelo texto traduzido.
- [Cartas](cartas.tsv) contém pares documentados nos lotes, com os números dos saves e rótulo EN. Cartas com duas faces podem ter nome composto. Consultar o lote antes de associar efeitos a uma face. Os rótulos do mod não são garantia de redação oficial.

## Critério de decisão

1. Identificar jogo, edição, expansão, carta, face e trecho. Preservar textos impressos, inclusive erros, com a proveniência de cada idioma.
2. Aplicar errata oficial pertinente ao texto que ela corrige e usar esclarecimentos oficiais para interpretar. Verificar aplicabilidade e revisão por assunto. Uma correção exclusiva de impressão PT não muda a mecânica EN. Documentar conflitos sem solução em vez de decidir pela data do arquivo.
3. Para conteúdo oficial, seguir o inglês corrigido na interpretação PT. Aplicar instrução específica da carta sobre a regra geral, respeitando restrições expressas. Guardar uma variante deliberada do autor em perfil próprio. Não converter tradução divergente em regra da casa sem confirmação.
4. Uma referência exige documento, idioma, edição, página e seção. Exemplo de colisão — §491.3b no Guia PT trata de dados mínimos, enquanto §491.3b da errata EN p. 2 trata de decks acessados pelo fundo. Somente o número não identifica uma regra.
5. Manter uma única decisão mecânica para todos os idiomas. Separar autor, controlador, alvo, janela, condição, custo, recusa, restrição e alteração do estado. Usar identificadores no estado e traduzir apenas a apresentação. Se faltar tradução, explicitar a língua disponível. Não disponibilizar o índice privado ao bot ou cliente durante a partida, pois inclui informações ocultas.

## Reprodução local

Executar na raiz com Python 3.13. O verificador de páginas usa pypdf (testado com 6.21.2).

```powershell
python tools/preparar_bilingue.py
python tools/preparar_bilingue.py --verificar
python revisao/faq/test_indice.py
python tools/preparar_bilingue.py --verificar --cache "../My Games/Tabletop Simulator/Mods/Images"
```

O primeiro comando substitui somente `private/revisao/ahb-i18n.json`, via arquivo temporário. O segundo apenas compara os bytes. Os testes usam o caminho padrão dos saves. Na geração e na comparação é possível usar `--saves` para indicar outra pasta contendo Release e EN_Release. Os PDFs e os saves precisam estar disponíveis localmente. Para reposição do PDF inglês, usar a URL em fontes.json e verificar o hash. Não publicar o acervo.

A chave interna de migração `ahb3.pt11.N` fica fixa ao número histórico do catálogo 1.1. O número atual do mod fica em outro campo. Não atribuir o mesmo identificador a conteúdo novo só por reutilizar um número. O catálogo tem 1.352 registros, dos quais os nove personalizados ficam fora. O índice inclui os três remapeamentos documentados em PROGRESS.md.

A verificação lê as tabelas do Global do EN Fan Update 2.0 sem executar o Lua. Reproduz a precedência de EN_cid nas linhas 6705–6710. Primeiro busca GUID junto com CardID em EN_CID_GUID, depois CardID em EN_CIDS e, por fim, conserva o número. Compara as contagens com o Release 1.3 Experimental (Versão 5). A concordância numérica sozinha não valida a imagem ou a mecânica. Os apelidos de objetos são evidência bruta. Nunca importar automaticamente como traduções.

## Riscos e verificações prioritárias

- **Almas Perdidas.** [Auditoria das quatro faces e oito ocorrências em cada idioma](ALMAS_PERDIDAS.md). Os seis registros com `face_conferida` estão liberados para identificar cartas. Usar `identidade_impressa.ocorrencias` por origem. A contagem bruta do Lua continua em `copias_mapeadas_en20`. A prévia da nº 10 em inglês tem falha reproduzida em ambas as pilhas. O quarto comando acima também confere as nove imagens no cache, sem copiá-las.
- **Sem vínculo entre os 64 lotes selecionados.** Para 430.11, simular compra e descarte com baralho vazio em efeito composto. Conferir cancelamento, uma perdição no cenário e recomposição, sem confundir com descarte vazio após explosão. O ramo em server/engine.js que repõe o baralho não prova cancelamento em todos os chamadores. Para Monster p. 3, distinguir baralho oculto, duas faces em jogo e exceções de Encoberto. Validar também o que chega ao cliente e ao bot.
- **Acerto de Contas.** Em Olhar de Innsmouth, testar entrada antes e durante a ficha, ordem escolhida e retomada após decisão. Não antecipar efeito adquirido na resolução. Ver também rumor 59900.
- **Cura.** Contrastar 975500.2 com 975800.2 usando dois investigadores no mesmo espaço e um terceiro fora. O primeiro limita ao controlador e já tem pista antes da cura. O segundo inclui cada investigador e aliado no espaço. Não deduzir obrigatoriedade da lista de alvos.
- **Diana.** Com duas perdições e duas faces 4, o critério literal é selecionar dois índices distintos. Comparar escolher só um mesmo havendo dois, repetir o índice e ter apenas um índice elegível. A FAQ não especifica a resolução de todos os casos de insuficiência. Preservar a dúvida separadamente.
- **Gatilhos.** #75 e Crucifixo da Zoey devem observar um vínculo uma vez nos dois sentidos. A regra não cria vínculo para Elusivo por mera presença. Em trocas usar controle com bônus passivo aplicado e outro com mera posse.
- **Busca.** Exercitar curiosidades a partir do topo e monstros a partir do fundo com ordem fixada. Não estender automaticamente a regra de característica positiva a toda exclusão de tipo. Validar separadamente o filtro não humano do lote 09.

Nenhum desses roteiros é resultado de uma nova partida. A liberação futura depende de confrontar a fonte, a decisão oferecida, o estado final e os eventos produzidos em cada consumidor.
