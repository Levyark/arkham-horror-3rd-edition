# Biblioteca privada de Arkham

Abra [a consulta local](private/biblioteca/index.html) no navegador. A consulta funciona sem rede e revela spoilers, inclusive versos de condições e alternativas de cenário. Mantenha-a fora da mesa compartilhada. O jogo usa os seus próprios arquivos e continua funcionando sem essa página.

- Pesquise por nome, uma expressão impressa, CardID do Tabletop ou número com cerquilha, como `#3`. Clique na carta para ampliar. Use Frente e Verso para alternar. Os dois leitores de texto podem ser conferidos separadamente.
- A aba Cenários inclui preparação, repositório, conexões, componentes iniciais e eventos. O filtro das cartas associa o grupo editorial do arquivo, códice inicial, eventos, anomalias ou terrores e fichas. Não delimita todas as cartas possíveis numa partida.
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

## Retomada no Windows

1. Preservar **private/biblioteca/revisoes.json**, **private/erratas.json**, as onze imagens de correção em private/art, os arquivos JSON privados do jogo e os originais do mod e acervo. Tudo isso fica fora do Git. Os scripts consultam AH_TTS, AH_SAVE e AH_ACERVO se definidos. O save de referência é o v8. O teste de inventário confere também as versões v9 no mesmo diretório.
2. Em máquina nova, use Python com Pillow, winocr, numpy e opencv-python e o reconhecimento de português do Windows. O segundo leitor foi testado com tesserocr 2.13.0 e os dados por do pacote abaixo. Estes dois comandos instalam apenas os componentes complementares no diretório de trabalho local.

```powershell
python -m pip install --only-binary=:all: --no-deps --target artifacts/ocr-py tesserocr==2.13.0
npm.cmd install --prefix artifacts/ocr-local --no-fund --no-audit --ignore-scripts '@tesseract.js-data/por@1.0.0'
```

3. Se mudar o save ou faltar alguma leitura, execute os três primeiros comandos abaixo. Eles retomam o trabalho por imagem. Para recompilar textos e o navegador com o cache existente, comece em `node tools/exportar_regras.mjs`. Não é necessário reimportar a mesa.

```powershell
python -X utf8 tools/biblioteca.py
python -X utf8 tools/simbolos.py
python -X utf8 tools/segunda_leitura.py
node tools/exportar_regras.mjs
python -X utf8 tools/compilar.py
python -X utf8 tools/test_biblioteca.py
npm.cmd run e2e -- -g Biblioteca
```

4. Ao corrigir uma leitura, guarde o texto em revisoes.json com a chave de imagem, preservando os registros existentes. Uma mesma imagem corrigida vale para todas as cópias. As onze erratas do proprietário têm origem própria e não aceitam esse tipo de substituição. Para corrigir um encontro, o valor também pode ser um objeto com `text` integral e `sections` com três pares `label` e `text` na ordem impressa. Cada trecho deve constar integralmente no texto. A compilação confere os nomes das faixas e preserva os leitores originais. Sem esse objeto o índice de trechos continua extraído das coordenadas do OCR. A alteração de um efeito do jogo requer testes específicos do motor.

O commit contém os procedimentos e a interface, sem imagens e transcrições privadas. Mantenha uma cópia local dos dados privados ao trocar de máquina.
