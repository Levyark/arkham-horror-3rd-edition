# INVENTARIO-RECURSOS

## Fontes locais — originais não alterados

- Save `AH BR com IA/Release/Versão 1.1 v8.json`: SHA-256 `42bba63919b7d61815e9402cb61d811d689214dacb4b5b1ec368f5654a16eb4e`; 10,056,425 bytes.
- Cache TTS local (`Mods/Images`, `Mods/Models`, `Mods/Assetbundles`), Acervo-do-Projeto-Arkham (site `dist/acervo`, inventário, documentos e banco/índices locais).
- Projeto externo Acervo apenas lido. Não usei requisições às URLs de Steam/UGC ou aos links da planilha; cache do próprio TTS e cópias do acervo locais.

## Extração principal

| Categoria | Quantidade | Observação |
|---|---:|---|
| Objetos recursivos do save | 3.766 | 2.303 cartas, 690 Custom_Tile, 209 Deck, 164 CardCustom e fichas/modelos/bags adicionais. |
| GUIDs repetidos | 891 | Preservados junto ao índice do baralho/origem; GUID isolado não é chave confiável. |
| URLs UGC identificadas | 1.492 | Inclui recursos não utilizados; **não quer dizer que foram baixados**. |
| URLs necessárias indisponíveis | 0 | Dentro do recorte de componentes importados, fonte encontrada no cache local. |
| Peças do cenário | 12 | Cinco bairros e sete segmentos de rua; OBJ, diffuse, ângulo e posição. |
| Cartas/fichas selecionadas | 385 | Inclui O Observador. Códice, evento, monstro, bairros, ruas, anomalia, manchete, bens, especiais e condições. Faces extraídas para WebP, carregadas sob demanda. |
| Fichas de investigador | 32 | 28 identidades e quatro variantes Recursive Echoes. Frente, verso, retratos, texto e preparação. |
| Bens do acervo | 99 | Informações e faces disponíveis no acervo do investigador. |
| Páginas indexadas | 65 | Aprenda a Jogar, Guia de Referência, FAQ, Calada da Noite, Sob Ondas Tenebrosas e Segredos da Ordem. |
| Miniatura animada | 1 | Agnes Baker em GLB, 10.022 triângulos, 78 ossos, 3.603.496 bytes no GLB base e 4.592.004 bytes no GLB com cinco clipes. [Procedimento](MINIATURAS.md). |
| Repositório do Mito | 14 fichas | 3 perdição, 2 monstro, 2 pista, 2 manchete, 1 explosão, 1 acerto e 3 em branco (normal). |

## Arquivos privados gerados

- `private/inventory.json`: lista de instâncias GUID/nome/tipo e sumário de recursos, hash do save e contadores.
- `private/catalog.json`, `game.json`, `rules.json`: dados normalizados do recorte. `private/art/`: duas malhas OBJ e 12 texturas de mapa, ícones, retratos, pedestais e seis PDFs indexados. O arquivo `private/art/agnes-baker.glb` é opcional. A pasta `private/cards/` contém 559 imagens WebP, num total de 187.549.828 bytes na medição de 14/12/2026.
- `private/rooms.sqlite` contém as salas reais. As suítes Playwright usam `artifacts/browser.sqlite` e `artifacts/playwright.sqlite`.
- As capturas PNG e JPG de `artifacts/` foram produzidas com os recursos locais. Não publicar.

## Atualização de 13/12/2026

O catálogo agora inclui `adjacent` com 15 locais e 7 ruas. A área central de cada bairro recebe pistas e anomalias. O Futuro é acessível pelo códice. Os retratos, malhas e imagens pré-existentes foram mantidos. O importador também lê as sete fichas do Mito, os cinco ícones de proficiência, recursos e o verso comum e as quatro cores dos marcadores. A reimportação local manteve o hash e não encontrou recursos ausentes.

## Direitos e manutenção

`private/` e `artifacts/` estão em `.gitignore`. Nada de imagens, PDFs, traduções ou textos de cartas é incluído nos commits. Isso é uma medida técnica de separação, **não uma opinião sobre o escopo da licença**. Mantenha os créditos, limite o uso ao autorizado pelos titulares e obtenha permissão antes de redistribuir/implantar assets. Exportar uma versão somente com o motor e recursos substituíveis está no roadmap.

A planilha do Acervo e a fonte local de inventário podem ser úteis para uma futura comparação de divergências; nenhuma alteração foi feita nas origens. Para atualizar, recopie os dados aprovados para o diretório local e rode o importador, comparando primeiro hashes/inventário e repetindo testes.
