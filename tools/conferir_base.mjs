// Confere a base em uso com o manifesto deixado por tools/gerar_base.py.
import {createHash} from 'node:crypto'
import {existsSync, readFileSync} from 'node:fs'
import {join} from 'node:path'

export const MANIFESTO = 'private/biblioteca/manifesto.json'

function digest(path) {
  const data = readFileSync(path)
  // Mesma regra de gerar_base.py: o Git pode trocar as quebras de linha dos textos.
  const content = path.endsWith('.sqlite') ? data : Buffer.from(data.toString('latin1').replaceAll('\r\n', '\n'), 'latin1')
  return createHash('sha256').update(content).digest('hex')
}

/** Lista o que saiu do lugar. Vazia quando a base corresponde às fontes. */
export function conferir(root) {
  const manifest = JSON.parse(readFileSync(join(root, MANIFESTO), 'utf8'))
  const changed = files => Object.entries(files)
    .filter(([path, sha]) => !existsSync(join(root, path)) || digest(join(root, path)) !== sha).map(([path]) => path)
  return [
    ...changed(manifest.gerados).map(path => `${path} foi alterado fora do gerador. Corrija a fonte e rode python tools/gerar_base.py --trocar.`),
    ...changed(manifest.fontes).map(path => `${path} mudou depois da última geração. Rode python tools/gerar_base.py --trocar.`),
  ]
}
