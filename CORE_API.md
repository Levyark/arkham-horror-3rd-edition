# Contrato da mesa e do motor

O protocolo de sessão está na **versão 1**. O estado salvo usa **schema 2**. O registro local de reprodução usa **format 1**. As três versões evoluem separadamente da versão do cérebro e da versão do mod.

## Canal da interface

[client/platform.js](client/platform.js) exporta `connectTable(entry, onMessage, onDisconnect)`. Retorna um canal com `connected`, `send(message)` e `close()`. O envio retorna falso se o canal estiver indisponível. Um envio bem-sucedido indica que a mensagem foi transmitida ao transporte. A confirmação do motor chega depois. O encerramento solicitado pela própria interface desativa os callbacks da conexão antiga.

O adaptador Web envia JSON em `/mesa` e acrescenta `protocol: 1` à entrada. Clientes antigos podem omitir esse campo. O servidor recusa versões explícitas incompatíveis. Cada conexão começa com **uma** das mensagens abaixo. Os códigos e identificadores são exemplos.

```json
{"a":"create","name":"Aurora","protocol":1}
{"a":"join","code":"A1B2C3D4E5","name":"Miguel","protocol":1}
{"a":"resume","code":"A1B2C3D4E5","token":"<segredo local>","protocol":1}
```

A sessão responde com `{welcome:{code,seat,token},protocol:1}` e uma vista inicial em `patch`. Os assentos começam em zero. O assento 0 é anfitrião. A identidade vem da sessão. O campo `player` de um comando indica o alvo de determinadas operações.

### Exemplo de um movimento

```json
{"a":"guided","name":"Mover","spot":"Gazeta de Arkham","expected":37}
```

O cliente usa a revisão que está vendo. Se houver um custo ou possível infração, a resposta pode conter `review`, `command` e `preview`. A interface apresenta o motivo e permite cancelar. Só após confirmação explícita reenvia o comando com `confirmRule: true` e a versão do estado indicada em `review.revision`. Mudanças na sala invalidam essa confirmação. O mecanismo de exceção não elimina a autorização por assento.

### Teste e escolha

| Mensagem | Resultado |
| --- | --- |
| `{"a":"preview","request":8,"command":{"a":"roll","skill":"Força","mod":0}}` | `{plan,request,revision}` apenas para o solicitante. Uma prévia atrasada é descartada pela interface. |
| `{"a":"roll","skill":"Força","mod":0,"expected":38}` | Rolagem confirmada. Enviar os bônus escolhidos quando a prévia os oferecer. |
| `{"a":"resolve"}` | Aplicar o resultado do teste guiado ativo. Uma rolagem avulsa usa `endRoll`. |
| `{"a":"opportunity","key":"<chave>","value":"<opção>","expected":39}` | Recalcular a oportunidade usando o inventário e o momento atuais. |
| `{"a":"answer","nonce":"<nonce>","value":"<opção>"}` | Responder a uma decisão de escolha. Preservar o tipo do valor recebido. |
| `{"a":"answer","nonce":"<nonce>","rows":[{"id":"<id>","damage":1,"horror":0}]}` | Atribuir perdas. O restante vai para a ficha do investigador. |
| `{"a":"image","id":"<id>"}` | Obter `{picture,data,png,side}` da face autorizada em base64. O pedido não fornece arquivo nem lado. |
| `{"a":"reserve","name":"Morto Assombroso","spot":"Estação Ferroviária"}` | Inserir exemplar avulso por nome do verso. Exige anfitrião, expansões e automação. |
| `{"a":"undo","expected":40,"step":40,"confirm":true}` | Desfazer como anfitrião com os números recebidos em `revision` e `undo.revision`. Revelações anteriores continuam conhecidas. |

Os exemplos são independentes. A lista completa de comandos e validações está em [engine.js](server/engine.js). Não reenviar automaticamente um comando mutável após uma desconexão. Retomar a sala e conferir a revisão.

### Recepção

- `{patch,reset,removed?}` atualiza campos de primeiro nível da vista individual. Quando `reset` for verdadeiro, limpar estado, prévias e imagens antigas. Excluir as chaves de `removed` e então aplicar `patch`, substituindo listas e objetos inteiros. Uma mudança de presença pode manter a mesma revisão.
- `question` com `type: "waiting"` indica decisão de outro assento. Quem recebeu o nonce deve devolvê-lo na resposta. As opções são recalculadas no servidor.
- `{error}` encerra o pedido com uma mensagem. `{review,command,preview}` exige uma decisão humana. Nenhuma dessas respostas equivale a um patch.

## Uso no processo local

[server/session.js](server/session.js) exporta `openSession(db, send, readPicture)`. O adaptador entrega objetos JSON por `receive(msg)` e chama `close()` ao sair. A conexão recebe mensagens via `send(obj)`. O transporte deve serializar os objetos antes de entregá-los a outro contexto. O repositório implementa `enter`, `save` e `drop` como em [store.js](server/store.js). A função síncrona `readPicture(file)` recebe uma referência já autorizada e retorna base64.

No processo confiável, `lobby(code)` cria a sala e `join(game,name)` acrescenta um assento. `apply(game,seat,msg)` devolve o próximo estado. `preview`, `view` e `image` fazem consultas. A aplicação deve persistir apenas o resultado de um comando aceito. Um save antigo passa por `migrate` na entrada. Um schema superior é recusado.

## Reprodução privada de um comando

```js
import {lobby,join} from './server/engine.js'
import {recordCommand,replayCommand} from './server/replay.js'

const initial=lobby('SIMULACAO')
join(initial,'Aurora')
const {game,trace}=recordCommand(initial,0,{a:'start'})
const repeated=replayCommand(initial,JSON.parse(JSON.stringify(trace)))
```

O registro contém comando, assento, sorteios com seus intervalos e hashes do JSON de entrada e saída. Repetir com o mesmo estado, ordem de serialização, motor e acervo. Diferenças de relógio dentro do estado também mudam o hash. Não há gravação automática da sala inteira. Não publicar o registro, pois ele permite reconstituir informações ocultas. O protocolo da sala não aceita fitas de sorteio.

Confira [tests/platform.test.js](tests/platform.test.js) para exemplos executáveis com SQLite em memória e sem navegador.
