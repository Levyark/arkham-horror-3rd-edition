import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname, join} from 'node:path'
import {MANIFESTO, conferir} from '../tools/conferir_base.mjs'

const waiting = !existsSync(MANIFESTO) && 'a base em uso ainda não foi gerada por tools/gerar_base.py'

test('a base em uso corresponde às fontes e ninguém a editou à mão', {skip: waiting}, () => {
  assert.deepEqual(conferir('.'), [])
})

// programas.json também sai de server/sections.js, headlines.js e reckoning.js. Vale o resultado, não o arquivo.
test('os programas da base são os que o servidor exporta hoje', {skip: !existsSync('private/biblioteca/programas.json')}, t => {
  const root = mkdtempSync(join(tmpdir(), 'programas-'))
  t.after(() => rmSync(root, {recursive: true}))
  execFileSync(process.execPath, ['tools/exportar_regras.mjs', join(root, 'programas.json')])
  const read = path => JSON.parse(readFileSync(path, 'utf8'))
  assert.deepEqual(read(join(root, 'programas.json')), read('private/biblioteca/programas.json'))
})

function project(t) {
  const root = mkdtempSync(join(tmpdir(), 'base-gerada-'))
  t.after(() => rmSync(root, {recursive: true}))
  const write = (path, text) => {
    mkdirSync(dirname(join(root, path)), {recursive: true})
    writeFileSync(join(root, path), text)
  }
  const sha = text => createHash('sha256').update(text).digest('hex')
  write('private/biblioteca/mundo.json', '{"a":1}\n')
  write('tools/regra.py', 'a = 1\n')
  write(MANIFESTO, JSON.stringify({
    gerados: {'private/biblioteca/mundo.json': sha('{"a":1}\n')},
    fontes: {'tools/regra.py': sha('a = 1\n')},
  }))
  return {root, write}
}

test('a conferência acusa arquivo gerado editado à mão', t => {
  const {root, write} = project(t)
  assert.deepEqual(conferir(root), [])
  write('private/biblioteca/mundo.json', '{"a":2}\n')
  const found = conferir(root)
  assert.equal(found.length, 1)
  assert.match(found[0], /mundo\.json foi alterado fora do gerador/)
})

test('a conferência acusa fonte alterada ou apagada sem nova geração', t => {
  const {root, write} = project(t)
  write('tools/regra.py', 'a = 2\n')
  assert.match(conferir(root).join(), /regra\.py mudou depois da última geração/)
  rmSync(join(root, 'tools/regra.py'))
  assert.equal(conferir(root).length, 1)
})

test('a conferência ignora a troca de quebras de linha do Git', t => {
  const {root, write} = project(t)
  write('tools/regra.py', 'a = 1\r\n')
  assert.deepEqual(conferir(root), [])
})
