# Miniaturas locais

## Preparar o ambiente

O fluxo foi executado no Windows com Python, UnityPy 1.25.4, NumPy, Pillow e Blender 5.3.0. O Blender Bridge verificou os operadores glTF e a estrutura do arquivo exportado. O processamento usa outro processo do Blender com configuração de fábrica e sem acesso à cena de trabalho.

1. Confirme o cache baixado pelo Tabletop Simulator e o save em `Saves/AH BR com IA/Release/*1.1 v8.json`. Defina `AH_TTS` se a pasta do simulador ficar fora da pasta de documentos.
2. No diretório do projeto, execute `python -X utf8 tools/miniatura.py --nome "Agnes Baker" --id agnes-baker`. Para outro caminho do Blender, forneça `--blender` seguido do executável. O script lê o URL no save apenas para localizar o arquivo em Mods/Assetbundles. Não grava no TTS.
3. Examine a contagem de triângulos e ossos e os tipos dos canais de animação. O manifesto e os PNGs intermediários ficam em `artifacts/modelo-agnes-baker`. O resultado fica em `private/art/agnes-baker.glb`. Ambas as pastas são ignoradas pelo Git.
4. Reinicie o servidor. Selecione Agnes e clique em **Miniatura**. Verifique olhos, direção dos pés, cabelo, costuras e encaixe na base. Confira o modo de papel em Configurações. Execute `npm.cmd run e2e`. A validação com modelo é condicional à presença do GLB.

## Conversão e limites

O script recupera cada SkinnedMeshRenderer com um material e o mesmo conjunto de ossos. As matrizes de ligação inversas posicionam a armadura. A conversão troca eixos, espelha X, reverte a ordem dos vértices das faces e preserva UV, normais e pesos. Reconstrói o mapa normal DXT5nm de alfa e verde. Usa cor base, corte alfa a 0,5, rugosidade aproximada e texturas PNG internas. Não reproduz shaders personalizados do Unity.

Agnes tem 7 malhas, 7 materiais, 10.022 triângulos, 78 ossos, 7 mapas de cor e 6 normais. A geometria foi mantida. O arquivo medido tem 3.603.496 bytes. O jogo mantém um grafo por identidade e interrompe a animação longe da peça, em aba oculta ou no modo econômico. A peça de papel permanece disponível se não houver modelo ou ocorrer erro na leitura.

Os cinco clipes do Avatar têm 130 vínculos de tipo 8 por clipe. Exigem conversão das curvas musculares e retargeting para os ossos. O ciclo Respiração local é uma animação própria de coluna e pescoço. Os clipes idle, trigger, insanity, delayed e death ainda não foram adaptados.

Para outro investigador, mude o nome do objeto no save e a chave da ficha no comando. Valide se o bundle tem mais de um personagem ou esqueleto, materiais múltiplos, convenções diferentes de canais ou eixos e ajustes de pose. O fluxo atual recusa malhas incompatíveis. Para monstros ainda falta mapear a identidade do modelo à carta, respeitar as duas faces e adaptar a postura exausta.
