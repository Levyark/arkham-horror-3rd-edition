# Verificador do contrato de testes 0.1.0

[Contrato](../../CONTRATO_TESTES.md) · [Critérios](ACEITACAO.md) · [Referência](vetores.json) · [Resultados da auditoria](../../PROGRESS.md)

## Execução

Na raiz, com os arquivos privados do projeto presentes e o executável Lua no PATH. Ambiente conferido com Node 26.14.0 e Lua 5.4.6.

```sh
node --test revisao/contrato/avaliar.test.mjs
node revisao/contrato/verificar.mjs
```

A primeira linha testa o avaliador com observações sintéticas. A segunda executa 61 casos em cada ambiente e três controles de face 6 vinculados a F04–F06. O verificador grava em `artifacts/contrato-testes.json` as entradas, a referência, as observações, os campos divergentes e as notas. O resumo em `artifacts/contrato-testes.tsv` repete o caso quando divergem vários campos. Contar os casos por identificador e ambiente. Os relatórios são locais e substituídos a cada execução.

O código 1 após a impressão da tabela indica divergência frente à referência ou entre JS e Lua. O código 2 indica somente cobertura incompleta. O código 0 exige que todo o escopo medido confira. Em erro de infraestrutura sem tabela, descartar qualquer relatório anterior como evidência da tentativa atual.

## Limites da medição

- O [roteiro](verificar.mjs) lê os vetores e os termos PT/EN. Separa a preparação dos valores esperados. Cada adaptador recebe apenas as entradas. Não lê o resultado do piloto. A comparação com a referência ocorre em [avaliar.mjs](avaliar.mjs), separada da paridade entre os dois cérebros.
- [Web](web.mjs) usa mesas novas de dois assentos em memória com os auxiliares de preparação do piloto. Explora as seleções opcionais oferecidas, executa uma seleção que atinge o máximo observado e compara a prévia com a rolagem. O conjunto é pequeno e fechado. Não é um algoritmo de seleção para um bot. Não abre servidor, navegador ou banco.
- Os dados usam captura e reprodução de sorteios. Somente as faces são substituídas pelas entradas do caso. Cada recusa é verificada contra o estado original. Para medir a contribuição individual ao total, repetir a rolagem com uma face por vez trocada por 1, que vale zero mesmo com +1 nestes casos. A diferença é uma medida indireta, válida para estes efeitos aditivos. Não extrapolar para efeitos dependentes do menor dado, de combinações ou da presença de 1. As repetições de controle não entram na contagem de sorteios do comando original.
- [Cérebros](cerebros.mjs) chama as APIs de cálculo, despacho, pós-teste e compilação disponíveis em JS e no módulo gerado, via [ponte Lua](ponte.lua). Os testes P verificam apenas proficiência e máximo anunciado nos cérebros. Não há seleção testemunha ou rolagem executada nesses planos. A paridade compara os campos retidos, inclusive as ofertas e operações, sem comparar traduções.
- Os testes F começam com as faces fixadas ou a seleção a tentar. Um máximo incorreto já medido em P é anotado separadamente. Os cérebros precisam receber a quantidade de sucessos preliminares. O adaptador fornece o total antes dos ajustes de +1, considerando o limiar de Rex e o 6 duplo. Esse total não prova capacidade de apuração. As ofertas imediatamente após rolar e as de pós-teste são medidas separadamente. Em F07 e F08, consultar o alias posterior investiga a janela, sem afirmar que o custo foi debitado duas vezes.
- Em F12–F15 os campos suplementares de seleção não constituem API de execução dos cérebros. Um plano compilado com sucesso não comprova que alvos inválidos seriam aceitos. Em F13 há evidência própria da quantidade no plano, sujeita à interpretação registrada. A recusa efetiva só é testável no Web.

## Leitura dos resultados

| Estado | Evidência |
|---|---|
| confere | Todos os campos do recorte avaliado coincidem. Em P o recorte dos cérebros é menor que o do Web. |
| diverge | Há pelo menos uma diferença observável. O JSON informa qual campo e os dois valores. |
| parcial | Há plano compatível no recorte observado, mas falta execução completa. |
| nao_observado | A decisão central de recusar ou aceitar não é exposta pela interface. |

Não usar este ensaio isoladamente para liberar o contrato. As verificações de persistência, concorrência, eventos completos, TTS físico e bot seguem na matriz de aceitação.
