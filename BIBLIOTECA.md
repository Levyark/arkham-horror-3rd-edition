# Biblioteca privada de Arkham

Abra [a consulta local](private/biblioteca/index.html) no navegador. A consulta funciona sem rede e revela spoilers, inclusive versos de condições e alternativas de cenário. Mantenha-a fora da mesa compartilhada. O jogo usa os seus próprios arquivos e continua funcionando sem essa página.

- Pesquise por nome, uma expressão impressa, CardID do Tabletop ou número com cerquilha, como `#3`. Clique na carta para ampliar. Use Frente e Verso para alternar. Os dois leitores de texto podem ser conferidos separadamente.
- A aba Cenários inclui preparação, repositório, conexões, componentes iniciais e eventos. A consulta mostra o baralho inicial e os eventos separados para mais tarde. Em três cenários, abra as diferenças entre a ficha e o cadastro para conferir o mapa. O filtro das cartas associa o grupo editorial do arquivo, códice inicial, eventos, anomalias ou terrores e fichas. Em Azathoth inclui os encontros guiados de rua e vizinhança. Não delimita todas as cartas possíveis numa partida.
- Em Cartas, use **OCR a conferir** para localizar as próximas leituras. O contador informa o número de cartas e o de imagens distintas. **Trechos guiados** seleciona encontros com programa no motor. **Revisão visual ou errata** seleciona registros com ao menos um lado conferido e abre esse lado.
- Em Regras, consulte páginas, verbetes e cartas de referência. Um mesmo termo pode ter definições em expansões diferentes. Consulte a errata e a edição da partida.
- Textos sinalizados com OCR ainda precisam de revisão, especialmente valores, sinais negativos, ícones, nomes, itálicos e as opções de encontros complexos. Catálogo e acervo indicam transcrições já existentes. Somente revisão visual, leitura visual e errata indicam intervenção direta nesta etapa. Notas resumem efeitos e podem conter spoilers. Os títulos que identificam cartas do arquivo foram normalizados para busca.

## Dados para o Tabletop e para testes

O banco [arkham.sqlite](private/biblioteca/arkham.sqlite) é independente de rooms.sqlite. Abra-o em somente leitura para estudo. [biblioteca.json](private/biblioteca/biblioteca.json) contém os objetos portáveis. As chaves de `cards` são o CardID convertido em texto. Em Lua, após decodificar o JSON, use `cards[tostring(id)]`. Conserve uma cópia local e selecione só os registros necessários para o cenário. Não colocar o JSON bruto em variáveis públicas do mod nem entregá-lo ao bot durante a jogada.

| Informação | Estrutura |
| --- | --- |
| Identidade de uma cópia | `instances` com caminho no save, GUID, pilhas e CardID. Cartas repetidas podem servir a preparações diferentes. |
| Registro e faces físicas | `cards`, `sides` e `images`. A frente física nem sempre é a face inicial. A chave da imagem liga o PNG aos dois leitores e às coordenadas. |
| Efeitos de encontro | `sections` contém posição, local ou faixa, texto, símbolos e, quando existente, o programa do motor. Posições de ícones consideram a imagem redimensionada para 406 px de largura. As caixas dos leitores usam pixels da imagem original. |
| Arquivo | `cards.number` numera de 1 a 165. `startup` relaciona a preparação ao número. `citations` guarda referências detectadas entre números, lado e contexto. Um link pode ser uma condição, uma remoção, uma consulta ou uma leitura. |
| Eventos | `events` discrimina a quantidade por espaço. No JSON use `event.doom` como lista de pares. A vizinhança sozinha não determina o espaço instável. |
| Suplementos | `scenarios`, `sources`, `rules` e `glossary`. A chave histórica azatoth-se-aproxima foi preservada. O nome exibido usa Azathoth. |
| Busca | `search` é o índice FTS5 sobre títulos e transcrições. As sugestões `hints` são marcas lexicais. Antes de programar um efeito, confira o contexto e o custo. |

```sql
SELECT tts,side,title FROM search WHERE search MATCH 'espólio';
SELECT tts,position,label,skills FROM sections WHERE program IS NOT NULL;
SELECT number,side,target,context FROM citations WHERE number=134;
SELECT tts,space,doom FROM events WHERE tts=39610;
```

## Base de conhecimento

O índice `knowledge` reúne as faces, os cabeçalhos conferidos separadamente, as páginas dos manuais, os verbetes, as referências, o preparo dos cenários, as sínteses do arquivo e as anotações de [REGRAS_BOT.md](REGRAS_BOT.md). Cada registro informa conteúdo, origem, localização, estado e assinatura SHA-256 do texto. Uma linha de tabela do caderno leva o respectivo cabeçalho. A posição no caderno pode mudar sem alterar o identificador se o título e a anotação permanecerem iguais.

| Consulta | Significado |
| --- | --- |
| `knowledge_cards` | `origem` identifica a carta descrita. `mencao` é uma remissão, inclusive por número do arquivo, CardID ou nome composto exato de bem inicial sem homônimo. |
| `knowledge_scenarios` | Associação ao cenário pela preparação, pelo tópico ou pelas cartas vinculadas. Inclui baralhos de terror e anomalia da ficha e encontros identificados pelo nome de uma peça no mapa. Uma relação cruzada pode incluir mais de um cenário. |
| `knowledge_search` | Busca por título e texto, inclusive observações e perguntas, sem exigir acentos. |
| JSON `knowledge.entries` | Índice portátil. As faces ficam em `cards` e as fontes dos livros em `rules`. As demais entradas levam `text`. Há totais por tipo, quantidade de imagens ainda em OCR e assinatura do caderno. |

Para estudar Ciência Alienígena (#57), inclusive as dúvidas, abra o SQLite em leitura e consulte

```sql
SELECT k.kind, k.status, c.relation, k.source, k.locator, k.body
FROM knowledge k JOIN knowledge_cards c ON c.entry = k.id
WHERE c.tts = 26800 ORDER BY c.relation DESC, k.kind, k.locator;

SELECT k.title, k.status, k.locator, k.body
FROM knowledge_search f JOIN knowledge k ON k.id = f.id
WHERE knowledge_search MATCH '"Elite"' ORDER BY rank;
```

**Rotina de estudo**. Salve a leitura da imagem pela chave em `private/biblioteca/revisoes.json`, a síntese numerada em [tools/arquivo.py](tools/arquivo.py) e o raciocínio no caderno com a referência da carta e do manual. Registre cada questão ou interpretação em linha separada. Use os prefixos `- **Dúvida**.`, `- **Interpretação**.`, `- **Hipótese**.`, `- **Convenção**.`, `- **Regra da mesa**.` ou `- **Síntese**.`. As demais linhas recebem `anotacao` por padrão. A indicação `revisao_parcial` cobre apenas os campos do cabeçalho. A leitura conferida de uma face não valida uma conclusão sobre a regra.

Nos encontros complexos, confira na imagem a abertura, os dois títulos e os dois resultados. Registre a chave de cada opção em `sections[].label` do arquivo privado de revisões. O campo `printed` da base continua guardando o título identificado pelo leitor automático. Um agente que joga só deve conhecer as opções apresentadas antes de escolher. Maculado, Procurado e Pacto Obscuro começam pela face física indicada em `initialSide`. Até a revelação, o identificador individual e a outra face ficam reservados ao moderador.

Gere com `python tools/gerar_base.py`, que escreve em `private/base-nova` e compara com a base em uso. Ponha em uso com `--trocar` e confira com `python -X utf8 tools/test_biblioteca.py` a cada lote. Registre o avanço em [PROGRESS.md](PROGRESS.md). Nunca edite um arquivo gerado (SQLite, JSON compilado, `tabletop.lua`, `dados.js`): a alteração se perde na próxima geração, e `tests/base-gerada.test.js` acusa. Imagem trocada depois do save de origem entra em `private/biblioteca/trocas_imagem.json`. Preserve as revisões privadas junto ao acervo local. Os arquivos derivados e as imagens ficam fora do Git.

## Retomada no Windows

1. Preservar **private/biblioteca/revisoes.json**, **private/erratas.json**, as onze imagens de correção em private/art, os arquivos JSON privados do jogo e os originais do mod e acervo. Tudo isso fica fora do Git. Os scripts consultam AH_TTS, AH_SAVE e AH_ACERVO se definidos. O save de referência é o v8. O teste de inventário confere também as versões v9 no mesmo diretório.
2. Em máquina nova, use Python com Pillow, winocr, numpy e opencv-python e o reconhecimento de português do Windows. O segundo leitor foi testado com tesserocr 2.13.0 e os dados por do pacote abaixo. Estes dois comandos instalam apenas os componentes complementares no diretório de trabalho local.

```powershell
python -m pip install --only-binary=:all: --no-deps --target artifacts/ocr-py tesserocr==2.13.0
npm.cmd install --prefix artifacts/ocr-local --no-fund --no-audit --ignore-scripts '@tesseract.js-data/por@1.0.0'
```

3. Um comando faz toda a sequência: inventário, leituras que faltarem, programas do servidor e compilação. Ele gera duas vezes, exige resultados iguais e lista cada diferença em `private/base-nova/comparacao.json`. Sem `--trocar`, a base em uso não muda. Com `--trocar`, a anterior fica em `private/base-anterior-DATA`, e o comando mostra como voltar com `--restaurar`.

```powershell
python tools/gerar_base.py
python tools/gerar_base.py --trocar
python -X utf8 tools/test_biblioteca.py
npm.cmd run e2e -- -g Biblioteca
```

4. Ao corrigir uma leitura, guarde o texto em revisoes.json com a chave de imagem, preservando os registros existentes. Uma mesma imagem corrigida vale para todas as cópias. As onze erratas do proprietário têm origem própria e não aceitam esse tipo de substituição. Para corrigir um encontro, o valor também pode ser um objeto com `text` integral e `sections` com três pares `label` e `text` na ordem impressa. Cada trecho deve constar integralmente no texto. A compilação confere os nomes das faixas e preserva os leitores originais. Sem esse objeto o índice de trechos continua extraído das coordenadas do OCR. A alteração de um efeito do jogo requer testes específicos do motor.

Nos 252 trechos guiados de Azathoth, cada habilidade aparece entre colchetes, seguida pelo modificador impresso quando houver. O compilador confere os testes, os valores em dinheiro, as perdas, as recuperações e a possibilidade de curar aliados em relação ao programa. A verificação usa as construções de frase das 84 cartas revisadas. Ao expandir, conferir os novos textos e estender os casos de teste. Uma comparação de valores não prova que a ordem das escolhas esteja correta.

O commit contém os procedimentos e a interface, sem imagens e transcrições privadas. Mantenha uma cópia local dos dados privados ao trocar de máquina.
## Consulta em Lua

A compilação também escreve [tabletop.lua](private/biblioteca/tabletop.lua). Para gerar apenas o módulo com os dados já compilados, rode `python -X utf8 tools/tabletop.py`. Verifique com `luac -p private/biblioteca/tabletop.lua` e `lua tools/test_tabletop.lua`. Estes exemplos rodam no interpretador local a partir da raiz do projeto.

```lua
local r = dofile("private/biblioteca/tabletop.lua")
local az = "approach_of_azathoth"
local inicio = r.instaveis(az)
local atuais, erro = r.instaveis(az, 1706)
local quantidade = r.carta(1706).perdicao[1].quantidade
local nome = r.arquivo(3).nome
local teste = r.trecho(960100, nil, 2)
local rua = r.trecho(964400, "Rua Arborizada 2")
local abertura, opcoes = r.trecho(61900, "Recife do Diabo")
```

O gerador cria um módulo sem acesso a disco, rede ou objetos da mesa. O carregador `dofile` fica somente no teste externo. Para uma futura integração local no Tabletop, incorporar o corpo gerado dentro de uma função local chamada uma vez e conservar o valor retornado. Nenhum script do save foi alterado. Ainda falta testar dentro do simulador.

- `ids()` devolve CardIDs numéricos em ordem crescente. `carta(id)` aceita também dígitos em texto. Inclui as onze erratas, a advertência da Wendy RE e os dados de consulta necessários, sem as imagens, os GUIDs das instâncias, posições de pilhas ou textos brutos dos leitores.
- `cenario(chave)` usa a chave Lua do próprio mod. `instaveis(chave, topo)` recebe apenas o último descarte. Descarte vazio é `nil`. Cenário inválido ou carta incompatível devolve `nil` e um motivo. A quantidade de perdição continua em `carta(id).perdicao`.
- `arquivo(numero)` identifica a carta e as referências por face. A ligação não implica revelar a carta de destino.
- `trecho(id, espaco, quantidade)` entende o local impresso, os três tipos de rua e as faixas de perdição ou terror. O segundo retorno em local de escolha contém as duas opções. Quando a seleção falha, retorna `nil` e o motivo. `revisado` marca revisão manual da transcrição por seção. `programa` traz os dados do motor quando houver automação. Ler esses dados não executa ações.
- As consultas retornam cópias. A integração futura deve limitar as informações devolvidas a cada pessoa. O índice inteiro contém spoilers e não deve ser distribuído aos jogadores.
## Preparação em Lua

A versão 3 acrescenta `r.preparo(chave)`. Os campos `eventos` e `separados` são listas de composição por CardID. Embaralhe só o lote adequado no momento indicado. `repositorio` contém as quantidades por tipo de ficha. `perdicao` registra as quantidades indicadas no mapa por peça, antes dos efeitos adicionais da preparação. `pecas`, `conexoes` e `rotas` registram a posição conhecida de componentes e as conexões de vizinhanças. O campo `espaco` só aparece em uma peça quando a fonte identifica o espaço. Não inferir adjacências de investigadores com base apenas nas vizinhanças.

```lua
local r = dofile("private/biblioteca/tabletop.lua")
local p = assert(r.preparo("dreams_of_rlyeh"))
assert(#p.eventos==16 and #p.separados==16)
assert(p.repositorio.branco==1)
```

O código de [preparo](tools/preparo.py) usa as imagens das fichas do mod em caso de divergência e mantém os dados anteriores em `sources` no SQLite. A correção não modifica os scripts do Tabletop. A consulta `instaveis` aceita eventos associados ao cenário mesmo quando pertencem à reserva inicial, pois podem já ter entrado em jogo.

## Banquete para Umôrdhoth em Lua

`r.banquete(mesa)` recebe a lista de números do códice ativo e os totais da ficha. Chamar entre resoluções. Após o aparecimento do épico, incluir `iniciais` e o booleano `derrotado`. O retorno contém reações possíveis e os atributos do épico quando aplicáveis. Escolher uma reação por vez e consultar novamente com o estado atualizado. O plano não resolve empates, nem detecta derrotas ou movimenta marcadores na mesa.

```lua
local r = dofile("private/biblioteca/tabletop.lua")
local estado = {codice={1,10,11},pistas=2,perdicao=8,marcadores=0}
local consulta = assert(r.banquete(estado))
assert(consulta.reacoes[1].carta==11)
local encontro = r.trecho(r.arquivo(14).id,"Bar do Hibb")
assert(encontro.plano[2].spot=="Delegacia de Polícia")
```

As cinco cartas #13 a #17 são do arquivo e entram em baralhos de vizinhança. Em seus 15 trechos, `plano` descreve a operação local, o aparecimento obrigatório e o retorno ao arquivo. Esses planos estão em `sections.details` no SQLite. O campo `programa` permanece reservado para automação da partida web.

## Véu do Crepúsculo em Lua

`r.veu(mesa)` recebe o códice ativo, pistas e perdições da ficha, e a lista completa de cicatrizes. Se uma cicatriz já foi curada, mantenha-a na lista com o campo `curada=true`. O acerto aceita o mesmo formato. Um nome de espaço como texto representa uma cicatriz aberta por compatibilidade. A consulta devolve `reacoes`, `acoes`, totais de cicatrizes e, quando aplicável, `epico`. As ações ainda dependem das restrições gerais do turno e do investigador.

```lua
local r = dofile("private/biblioteca/tabletop.lua")
local mesa = {codice={2,21,25,27}, pistas=2, perdicao=8, iniciais=2, derrotado=false,
    cicatrizes={{espaco="Caverna Negra",curada=true},"Observatório"},
    espaco="Observatório", anomalias={"Universidade do Miskatonic"}, descarte=false}
local plano = assert(r.veu(mesa))
assert(plano.epico.vida==9 and #plano.acoes==2)
mesa.evento = {tipo="encontro", trecho=r.trecho(964400,"Rua com Ponte 1")}
assert(r.veu(mesa).reacoes[1].passos[1].tipo=="interromper_encontro")
```

- Só forneça `espaco` para consultar as ações locais. Com #25 ativa, informe as vizinhanças com anomalias em `anomalias` e o topo em `descarte` (false quando vazio). Para #27, informe a quantidade inicial de investigadores e se o Serviçal foi derrotado.
- Envie `evento` uma única vez por ocorrência. Use `{tipo="anomalia",bairro="Ribeira",perdicao={["Cemitério"]=3}}` depois do aparecimento da anomalia. Use `{tipo="acrescentar_26"}` apenas na entrada da frente de #26. Ler o verso diretamente dispensa esse evento. As opções de colocação vêm agrupadas por vizinhança. Se faltarem alvos, o plano sinaliza `insuficientes` para decisão da mesa.
- Para #27, passe o trecho retornado por `trecho` quando a leitura alcançar a menção a Carl Sanford. Para #28, passe `tipo="desengajar"` e o espaço do investigador em `espaco`, ou `tipo="espreitador"` e o espaço do monstro.
- Resolva uma reação por vez. A adesão é individual e a decisão posterior de trair é do grupo. O plano devolve a condição de vitória e preserva a decisão de quem é realmente leal à Loja.

## Ecos das Profundezas em Lua

`r.ecos(mesa)` consulta as duas linhas do códice simultaneamente. Informe os totais de pistas, perdições e marcadores da ficha. Com #31 ativa, mantenha separadas as listas de números reservados e anexados. O total das listas e dos marcadores precisa ser quatro. A mesa sorteia entre as reservadas ao pagar a ação do Observatório. A consulta não revela uma ordem futura de sorteio.

```lua
local r = dofile("private/biblioteca/tabletop.lua")
local mesa = {codice={2,30,31}, pistas=2, perdicao=3, marcadores=1,
    separadas={34,35}, anexadas={33}, espaco="Observatório", espolios=2}
assert(#r.ecos(mesa).acoes[1].reserva==2)
mesa.espaco=nil
mesa.evento={tipo="apos_encontro",bairro="Centro"}
local teste=r.ecos(mesa).reacoes[1].passos[1]
assert(teste.habilidade=="Observação" and teste.espolios_maximos==2)
```

- O evento usa a vizinhança em que o encontro foi resolvido. A escolha de gastar espólios ocorre antes de rolar. Na falha, a carta permanece anexada. No sucesso, retire a carta da lista e some um marcador à ficha. Consulte de novo sem o evento.
- Para consultar a ação de #36, informe `espaco="Docas do Rio"` e `espolios`. Ao entrar #37 ou #38, informe `iniciais` e `servical_derrotado`. Com #38, informe também `dano_cthulhu` e, para derrota por outro efeito, `cthulhu_derrotado=true`.
- A tabela `epicos` usa os números das cartas como chaves. Para a ativação, informe por exemplo `evento={tipo="ativacao",numero=39,preparado=true}`. Cada ativação é independente de um ataque ou de um Acerto de Contas.

## Acerto de Contas em Lua

Na versão 2, `r.acerto(chave, mesa)` lê apenas os campos públicos necessários para a regra daquela ficha. Retorna um plano ordenado ou `nil` com um motivo. Uma lista vazia significa que a regra não exige nada neste estado. O plano não toca nos objetos nem resolve reações do códice, condições ou rumores. `alternativa` representa uma saída opcional, `escolher` uma lista de destinos para decisão. Se o mapa ou os alvos mudarem durante a resolução, confira o estado antes do passo seguinte. O planejador não executa o turno do jogador.

```lua
local r = dofile("private/biblioteca/tabletop.lua")
local plano, motivo = r.acerto("approach_of_azathoth", {
    monstros = {
        {id=1, atributos={"humano","cultista"}, espaco="Estação Ferroviária"},
        {id=2, atributos={"cultista"}, espaco="Rua atual"}
    },
    ruas = {["Rua atual"]={"Gazeta de Arkham","Praça da Independência"}}
})
assert(plano, motivo)
assert(plano[1].espaco == "Estação Ferroviária")
assert(#plano[2].escolher == 2)
```

Os exemplos completos de entrada dos 13 cenários estão em [test_tabletop.lua](tools/test_tabletop.lua). Usar os nomes dos espaços conforme o índice. Informar apenas investigadores ativos, com `id` e `espaco`, e todos os monstros em jogo. Os atributos devem estar em português e minúsculas. Informar listas vazias explicitamente. Nos mapas de contagem fornecidos, locais omitidos têm zero fichas. Para o acerto, `descarte=false` significa que a pilha está vazia. Omissão significa que o topo é desconhecido. A consulta isolada `instaveis` conserva a convenção de `nil` para pilha vazia.

O mapa de preparação pode ser diferente do mapa atual. Em Sonhos de R’lyeh e A Chave e o Portal há eventos separados para entrar em jogo depois. Não formar o baralho inicial simplesmente enumerando todas as cartas associadas a um cenário. Consulte a preparação e o códice.
