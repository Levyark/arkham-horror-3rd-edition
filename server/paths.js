import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'

// O diretório de execução de um atalho pode ser diferente do diretório do pacote.
// Usado apenas com caminhos do manifesto local, nunca com caminhos enviados pelo cliente.
const root=fileURLToPath(new URL('../',import.meta.url))
export const resourcePath=name=>resolve(root,name)
export const databasePath=()=>process.env.ARKHAM_DB||resourcePath('private/rooms.sqlite')
