// Mesa de ensaio: o jogo de verdade, em outra porta e com salas próprias, sem tocar nas suas partidas.
// Com ?teste no endereço, o painel "Efeitos do mapa" mostra cada efeito sem mexer na partida.
import {spawn} from 'node:child_process'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
const raiz=process.env.ARKHAM_RAIZ||resolve(fileURLToPath(new URL('./',import.meta.url)),'../../..'),porta=process.env.PORT||'4191'
const jogo=spawn(process.execPath,[resolve(raiz,'server/main.js')],{cwd:raiz,stdio:'inherit',env:{...process.env,PORT:porta,HOST:'127.0.0.1',ARKHAM_DB:process.env.ARKHAM_DB||resolve(raiz,'private/salas-do-prototipo.sqlite')}})
jogo.on('exit',c=>process.exit(c??1))
for(const s of ['SIGINT','SIGTERM'])process.on(s,()=>jogo.kill())
