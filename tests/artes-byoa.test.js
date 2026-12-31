import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { deflateRawSync } from 'node:zlib'
import { spawn } from 'node:child_process'
import WebSocket from 'ws'
import { extractZip, listZipEntries, normalizeEntryName } from '../server/zip.js'
import { createAssetManager } from '../server/assets.js'
import { resourcePath } from '../server/paths.js'

// Cria um arquivo ZIP válido em memória (Store ou Deflate) para testes determinísticos.
function makeZip(entries) {
  const locals = []
  const centrals = []
  let offset = 0
  const crcTable = new Uint32Array(256)
  for (let i = 0; i < 256; i++) {
    let c = i
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1)
    crcTable[i] = c >>> 0
  }
  const crc32 = buf => {
    let c = 0xffffffff
    for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
    return (c ^ 0xffffffff) >>> 0
  }
  for (const { name, data, deflate = false } of entries) {
    const raw = Buffer.isBuffer(data) ? data : Buffer.from(data)
    const comp = deflate ? deflateRawSync(raw) : raw
    const method = deflate ? 8 : 0
    const crc = crc32(raw)
    const nameBuf = Buffer.from(name, 'utf8')

    const lfh = Buffer.alloc(30)
    lfh.writeUInt32LE(0x04034b50, 0)
    lfh.writeUInt16LE(20, 4)
    lfh.writeUInt16LE(0x0800, 6)
    lfh.writeUInt16LE(method, 8)
    lfh.writeUInt32LE(crc, 14)
    lfh.writeUInt32LE(comp.length, 18)
    lfh.writeUInt32LE(raw.length, 22)
    lfh.writeUInt16LE(nameBuf.length, 26)
    locals.push(lfh, nameBuf, comp)

    const cd = Buffer.alloc(46)
    cd.writeUInt32LE(0x02014b50, 0)
    cd.writeUInt16LE(20, 4)
    cd.writeUInt16LE(20, 6)
    cd.writeUInt16LE(0x0800, 8)
    cd.writeUInt16LE(method, 10)
    cd.writeUInt32LE(crc, 16)
    cd.writeUInt32LE(comp.length, 20)
    cd.writeUInt32LE(raw.length, 24)
    cd.writeUInt16LE(nameBuf.length, 28)
    cd.writeUInt32LE(offset, 42)
    centrals.push(cd, nameBuf)

    offset += lfh.length + nameBuf.length + comp.length
  }
  const cdBuf = Buffer.concat(centrals)
  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054b50, 0)
  eocd.writeUInt16LE(entries.length, 8)
  eocd.writeUInt16LE(entries.length, 10)
  eocd.writeUInt32LE(cdBuf.length, 12)
  eocd.writeUInt32LE(offset, 16)
  return Buffer.concat([...locals, cdBuf, eocd])
}

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)
const TINY_JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xff, 0xd9])

test('server/zip.js extrai Store/Deflate e bloqueia Zip Slip e extensões proibidas', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'arkham-zip-'))
  try {
    assert.equal(normalizeEntryName('../evil.png'), null)
    assert.equal(normalizeEntryName('art/../../evil.webp'), null)
    assert.equal(normalizeEntryName('/abs/path.png'), null)
    assert.equal(normalizeEntryName('C:/windows/system32/a.png'), null)
    assert.equal(normalizeEntryName('art/script.js'), null)
    assert.equal(normalizeEntryName('art/page.html'), null)
    assert.equal(normalizeEntryName('art/run.exe'), null)
    assert.equal(normalizeEntryName('art/ok.webp'), 'art/ok.webp')
    assert.equal(normalizeEntryName('manifest.json'), 'manifest.json')

    const zipPath = join(dir, 'test.zip')
    const outDir = join(dir, 'out')
    mkdirSync(outDir)
    writeFileSync(zipPath, makeZip([
      { name: 'art/city.png', data: TINY_PNG, deflate: false },
      { name: 'art/district.obj', data: Buffer.from('v 0 0 0\n'.repeat(20)), deflate: true },
      { name: '../escape.png', data: TINY_PNG },
      { name: 'art/hack.js', data: Buffer.from('alert(1)') },
      { name: 'art/malware.exe', data: Buffer.from('MZ') },
      { name: 'manifest.json', data: Buffer.from('{"ok":true}'), deflate: true },
    ]))

    const list = listZipEntries(zipPath)
    assert.equal(list.length, 6)

    const stats = await extractZip(zipPath, name => join(outDir, name))
    assert.equal(stats.installed, 3)
    assert.equal(stats.rejected, 3)
    assert.equal(existsSync(join(outDir, 'art/city.png')), true)
    assert.equal(readFileSync(join(outDir, 'art/district.obj'), 'utf8'), 'v 0 0 0\n'.repeat(20))
    assert.equal(existsSync(join(dir, 'escape.png')), false)
    assert.equal(existsSync(join(outDir, 'art/hack.js')), false)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('server/assets.js resolve extensões alternativas, aliases tts e precedência do art-pack', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'arkham-assets-'))
  try {
    const legacyArt = join(dir, 'art')
    mkdirSync(legacyArt, { recursive: true })
    writeFileSync(join(legacyArt, 'city.webp'), Buffer.from('LEGACY_CITY'))

    const catalog = {
      tiles: [{ tag: 'zona_norte', guid: 'd98b57', model: 'district.obj' }],
      people: { 'agnes-baker': { id: 'agnes-baker', name: 'Agnes Baker', portrait: 'agnes-baker.webp', faces: [] } },
      assets: { 'Herança': { name: 'Herança', image: 'bem-heranca.webp' } },
      icons: { 'Pista': 'Pista.webp' },
      myth: [{ image: 'mito-0.webp' }],
      scenarios: {},
    }
    const cards = {
      ev1: { tts: 40403, name: 'Azathoth', front: 'REALSTEM123-1-1-0.webp', back: 'BACKSTEM456-1-1-0.webp' },
    }
    const bibCards = {
      40403: { name: 'Azathoth', sides: { Face: { image: 'REALSTEM123-1-1-0' }, Back: { image: 'BACKSTEM456-1-1-0' } } },
    }
    const mgr = createAssetManager({ catalog, cards, rules: { pages: [] }, bibCards, rootDir: dir })

    // Legado funciona inicialmente
    assert.equal(readFileSync(mgr.resolvePublicArt('city.webp').path, 'utf8'), 'LEGACY_CITY')
    assert.equal(mgr.getStatus().ready, false)

    // Upload em lote sobrescreve city com .jpg e usa alias tts-40403-Face
    const res = mgr.installBatch([
      { name: 'city.jpg', dataBase64: TINY_JPG.toString('base64') },
      { name: 'tts-40403-Face.png', dataBase64: TINY_PNG.toString('base64') },
      { name: 'agnes-baker.glb', dataBase64: Buffer.from('glTFmock').toString('base64') },
    ])
    assert.equal(res.installed, 3)
    assert.ok(res.artVersion > 1)

    const cityHit = mgr.resolvePublicArt('city.webp')
    assert.equal(cityHit.mime, 'image/jpeg')
    assert.deepEqual(readFileSync(cityHit.path), TINY_JPG)

    const cardHit = mgr.resolveCardImage('REALSTEM123-1-1-0.webp')
    assert.equal(cardHit.mime, 'image/png')
    assert.deepEqual(readFileSync(cardHit.path), TINY_PNG)

    const sheetAlias = mgr.resolvePublicArt('tts-40403-Face.webp')
    assert.equal(sheetAlias.mime, 'image/png')

    assert.deepEqual(mgr.listFigures(), ['agnes-baker'])

    // Limpar pacote preserva legado
    mgr.clearPack()
    assert.equal(readFileSync(mgr.resolvePublicArt('city.webp').path, 'utf8'), 'LEGACY_CITY')
    assert.deepEqual(mgr.listFigures(), [])
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('Servidor sobe com AH_ART_ROOT vazio, aceita ZIP e lote sem reiniciar, entrega MIME real e bloqueia proxy (403)', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'arkham-empty-srv-'))
  const dbPath = join(dir, 'test.sqlite')
  const port = 4231
  const proc = spawn(process.execPath, [resourcePath('server/main.js')], {
    cwd: resourcePath('.'),
    env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), ARKHAM_DB: dbPath, AH_ART_ROOT: dir },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  const base = `http://127.0.0.1:${port}`
  try {
    await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('Servidor não iniciou a tempo')), 8000)
      proc.stdout.on('data', d => { if (String(d).includes(String(port))) { clearTimeout(t); resolve() } })
      proc.stderr.on('data', d => { /* ignora avisos */ })
      proc.on('exit', c => { clearTimeout(t); reject(new Error('Servidor saiu com código ' + c)) })
    })

    // 1. Boot limpo com zero artes
    const st0 = await (await fetch(`${base}/api/assets/status`)).json()
    assert.equal(st0.present, 0)
    assert.equal(st0.ready, false)
    assert.equal(st0.isHostClient, true)
    assert.equal((await fetch(`${base}/figures.json`)).status, 200)
    assert.deepEqual(await (await fetch(`${base}/figures.json`)).json(), [])
    assert.equal((await fetch(`${base}/art/city.webp`)).status, 404)

    // 2. Simular cabeçalho de túnel Cloudflare -> 403 em rotas administrativas, 200 em status público
    const proxiedStatus = await fetch(`${base}/api/assets/status`, { headers: { 'cf-connecting-ip': '203.0.113.5' } })
    assert.equal(proxiedStatus.status, 200)
    assert.equal((await proxiedStatus.json()).isHostClient, false)

    for (const [m, p] of [['GET', '/api/assets/manifest'], ['POST', '/api/assets/clear'], ['GET', '/api/host/status'], ['POST', '/api/host/tunnel/start']]) {
      const r = await fetch(`${base}${p}`, { method: m, headers: { 'cf-connecting-ip': '203.0.113.5' } })
      assert.equal(r.status, 403, `${m} ${p} deveria bloquear proxy com 403`)
    }

    // 3. Descobrir uma carta real do jogo para testar entrega via WebSocket com MIME PNG
    const game = JSON.parse(readFileSync(resourcePath('private/game.json'), 'utf8'))
    const sampleCard = Object.values(game.cards).find(c => c.front && c.tts)
    assert.ok(sampleCard)
    const sampleStem = sampleCard.front.replace(/\.[^.]+$/, '')

    // 4. Upload de ZIP com city.png, ficha de cenário e uma carta real
    const zipBuf = makeZip([
      { name: 'art/city.png', data: TINY_PNG, deflate: false },
      { name: 'art/agnes-baker.glb', data: Buffer.from('glTFmini'), deflate: true },
      { name: `cards/${sampleStem}.png`, data: TINY_PNG, deflate: false },
    ])
    const upRes = await fetch(`${base}/api/assets/upload-zip?overwrite=1`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/zip' },
      body: zipBuf,
    })
    assert.equal(upRes.status, 202)
    const { jobId } = await upRes.json()
    let job
    for (let i = 0; i < 40; i++) {
      job = await (await fetch(`${base}/api/assets/job/${jobId}`)).json()
      if (job.state !== 'running') break
      await new Promise(r => setTimeout(r, 80))
    }
    assert.equal(job.state, 'done')
    assert.equal(job.installed, 3)

    // 5. Servir imediatamente sem reiniciar!
    const cityRes = await fetch(`${base}/art/city.webp`)
    assert.equal(cityRes.status, 200)
    assert.equal(cityRes.headers.get('content-type'), 'image/png')
    assert.deepEqual(await (await fetch(`${base}/figures.json`)).json(), ['agnes-baker'])

    // 6. Testar WebSocket imagem usando o MIME real (PNG mesmo quando game.json registra .webp)
    const ws = new WebSocket(`ws://127.0.0.1:${port}/mesa`, { headers: { Origin: base } })
    await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('WS timeout')), 6000)
      let gotRoom = false
      ws.on('open', () => ws.send(JSON.stringify({ a: 'create', name: 'Teste', protocol: 1 })))
      ws.on('message', raw => {
        const m = JSON.parse(raw)
        if (m.welcome && !gotRoom) {
          gotRoom = true
          ws.send(JSON.stringify({ a: 'start' }))
        }
        if (m.patch?.table) {
          const onTable = m.patch.table.find(c => c.zone === 'Cenário' || c.zone === 'Códice')
          if (onTable) {
            clearTimeout(t)
            resolve()
          }
        }
      })
      ws.on('error', reject)
    })
    ws.close()
  } finally {
    proc.kill()
    await new Promise(r => setTimeout(r, 200))
    rmSync(dir, { recursive: true, force: true })
  }
})
