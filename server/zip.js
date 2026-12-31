import { openSync, closeSync, readSync, statSync, mkdirSync, createWriteStream, unlinkSync, renameSync, existsSync } from 'node:fs'
import { dirname, extname, posix } from 'node:path'
import { createInflateRaw } from 'node:zlib'
import { Readable, Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'

export const ALLOWED_EXTENSIONS = new Set([
  '.webp', '.png', '.jpg', '.jpeg', '.obj', '.glb', '.pdf',
])

export function isAllowedEntryName(name) {
  if (!name || typeof name !== 'string') return false
  if (name.includes('\0')) return false
  const norm = name.replaceAll('\\', '/')
  if (norm.startsWith('/') || /^[a-zA-Z]:/.test(norm)) return false
  if (norm.endsWith('/')) return false
  const parts = norm.split('/')
  if (parts.some(p => !p || p === '..' || p === '.')) return false
  const base = parts.at(-1).toLowerCase()
  if (base === 'manifest.json') return true
  return ALLOWED_EXTENSIONS.has(extname(base))
}

export function normalizeEntryName(name) {
  if (!name || typeof name !== 'string' || name.includes('\0')) return null
  const replaced = name.replaceAll('\\', '/')
  if (replaced.startsWith('/') || /^[a-zA-Z]:/.test(replaced) || replaced.endsWith('/')) return null
  const parts = replaced.split('/')
  if (parts.some(p => p === '..')) return null
  const norm = posix.normalize(replaced)
  if (!norm || norm === '.' || norm.startsWith('/') || norm.startsWith('../')) return null
  if (!isAllowedEntryName(norm)) return null
  return norm
}

function readRange(fd, offset, length) {
  const buf = Buffer.allocUnsafe(length)
  let total = 0
  while (total < length) {
    const n = readSync(fd, buf, total, length - total, offset + total)
    if (n <= 0) throw new Error('Arquivo ZIP truncado ou inválido.')
    total += n
  }
  return buf
}

function readUInt64LE(buf, offset) {
  const v = buf.readBigUInt64LE(offset)
  if (v > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error('Tamanho ZIP excede limite suportado.')
  return Number(v)
}

function findEocd(fd, fileSize) {
  const maxComment = 65535
  const searchLen = Math.min(fileSize, 22 + maxComment)
  if (searchLen < 22) throw new Error('Arquivo ZIP inválido (muito pequeno).')
  const tailOffset = fileSize - searchLen
  const buf = readRange(fd, tailOffset, searchLen)
  let eocdPos = -1
  for (let i = searchLen - 22; i >= 0; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      const commentLen = buf.readUInt16LE(i + 20)
      if (i + 22 + commentLen === searchLen) {
        eocdPos = i
        break
      }
    }
  }
  if (eocdPos === -1) throw new Error('Diretório central do ZIP não encontrado.')
  let totalEntries = buf.readUInt16LE(eocdPos + 10)
  let cdSize = buf.readUInt32LE(eocdPos + 12)
  let cdOffset = buf.readUInt32LE(eocdPos + 16)
  const needsZip64 =
    totalEntries === 0xffff || cdSize === 0xffffffff || cdOffset === 0xffffffff

  if (needsZip64) {
    const locatorPos = eocdPos - 20
    if (locatorPos < 0 || buf.readUInt32LE(locatorPos) !== 0x07064b50) {
      throw new Error('Registro ZIP64 locator ausente ou corrompido.')
    }
    const zip64EocdOffset = readUInt64LE(buf, locatorPos + 8)
    const z64 = readRange(fd, zip64EocdOffset, 56)
    if (z64.readUInt32LE(0) !== 0x06064b50) {
      throw new Error('Cabeçalho ZIP64 inválido.')
    }
    totalEntries = readUInt64LE(z64, 32)
    cdSize = readUInt64LE(z64, 40)
    cdOffset = readUInt64LE(z64, 48)
  }
  return { totalEntries, cdSize, cdOffset }
}

function parseZip64Extra(extra, sizes) {
  let pos = 0
  while (pos + 4 <= extra.length) {
    const id = extra.readUInt16LE(pos)
    const len = extra.readUInt16LE(pos + 2)
    pos += 4
    if (pos + len > extra.length) break
    if (id === 0x0001) {
      let ep = pos
      if (sizes.uncompSize === 0xffffffff && ep + 8 <= pos + len) {
        sizes.uncompSize = readUInt64LE(extra, ep)
        ep += 8
      }
      if (sizes.compSize === 0xffffffff && ep + 8 <= pos + len) {
        sizes.compSize = readUInt64LE(extra, ep)
        ep += 8
      }
      if (sizes.localOffset === 0xffffffff && ep + 8 <= pos + len) {
        sizes.localOffset = readUInt64LE(extra, ep)
        ep += 8
      }
    }
    pos += len
  }
}

export function listZipEntries(zipPath) {
  const size = statSync(zipPath).size
  const fd = openSync(zipPath, 'r')
  try {
    const { totalEntries, cdSize, cdOffset } = findEocd(fd, size)
    if (cdOffset + cdSize > size) throw new Error('Diretório central do ZIP fora dos limites.')
    const cdBuf = readRange(fd, cdOffset, cdSize)
    const entries = []
    let pos = 0
    for (let i = 0; i < totalEntries; i++) {
      if (pos + 46 > cdBuf.length || cdBuf.readUInt32LE(pos) !== 0x02014b50) {
        throw new Error('Entrada do diretório central do ZIP inválida.')
      }
      const flags = cdBuf.readUInt16LE(pos + 8)
      const method = cdBuf.readUInt16LE(pos + 10)
      const crc32 = cdBuf.readUInt32LE(pos + 16)
      const sizes = {
        compSize: cdBuf.readUInt32LE(pos + 20),
        uncompSize: cdBuf.readUInt32LE(pos + 24),
        localOffset: cdBuf.readUInt32LE(pos + 42),
      }
      const nameLen = cdBuf.readUInt16LE(pos + 28)
      const extraLen = cdBuf.readUInt16LE(pos + 30)
      const commentLen = cdBuf.readUInt16LE(pos + 32)
      const nameBuf = cdBuf.subarray(pos + 46, pos + 46 + nameLen)
      const extra = cdBuf.subarray(pos + 46 + nameLen, pos + 46 + nameLen + extraLen)
      pos += 46 + nameLen + extraLen + commentLen
      parseZip64Extra(extra, sizes)
      const utf8 = (flags & 0x0800) !== 0
      const rawName = nameBuf.toString(utf8 ? 'utf8' : 'latin1')
      entries.push({
        rawName,
        method,
        crc32,
        encrypted: (flags & 0x0001) !== 0,
        compSize: sizes.compSize,
        uncompSize: sizes.uncompSize,
        localOffset: sizes.localOffset,
      })
    }
    return entries
  } finally {
    closeSync(fd)
  }
}

function sliceStream(fd, startOffset, byteLength, chunkSize = 256 * 1024) {
  let pos = startOffset
  let rem = byteLength
  return new Readable({
    read() {
      if (rem <= 0) {
        this.push(null)
        return
      }
      const toRead = Math.min(chunkSize, rem)
      const buf = Buffer.allocUnsafe(toRead)
      try {
        const n = readSync(fd, buf, 0, toRead, pos)
        if (n <= 0) {
          this.destroy(new Error('Leitura truncada dentro do ZIP.'))
          return
        }
        pos += n
        rem -= n
        this.push(n === toRead ? buf : buf.subarray(0, n))
      } catch (err) {
        this.destroy(err)
      }
    },
  })
}

export async function extractZip(zipPath, resolveTarget, { overwrite = true, onProgress, maxEntryBytes = 512 * 1024 * 1024 } = {}) {
  const entries = listZipEntries(zipPath)
  const fileSize = statSync(zipPath).size
  const fd = openSync(zipPath, 'r')
  const stats = {
    total: entries.length,
    processed: 0,
    installed: 0,
    skipped: 0,
    ignored: 0,
    rejected: 0,
    bytesWritten: 0,
  }
  try {
    for (const entry of entries) {
      stats.processed++
      if (entry.rawName.endsWith('/') || entry.rawName.endsWith('\\')) {
        stats.ignored++
        onProgress?.(stats, entry.rawName)
        continue
      }
      const safeName = normalizeEntryName(entry.rawName)
      if (!safeName) {
        stats.rejected++
        onProgress?.(stats, entry.rawName)
        continue
      }
      if (entry.encrypted) {
        stats.rejected++
        onProgress?.(stats, safeName)
        continue
      }
      if (entry.method !== 0 && entry.method !== 8) {
        stats.rejected++
        onProgress?.(stats, safeName)
        continue
      }
      if (entry.uncompSize > maxEntryBytes) {
        stats.rejected++
        onProgress?.(stats, safeName)
        continue
      }
      const dest = resolveTarget(safeName, entry)
      if (!dest) {
        stats.ignored++
        onProgress?.(stats, safeName)
        continue
      }
      if (typeof dest === 'object' && dest.skip) {
        stats.skipped++
        onProgress?.(stats, safeName)
        continue
      }
      const destPath = typeof dest === 'string' ? dest : dest.path
      const lfh = readRange(fd, entry.localOffset, 30)
      if (lfh.readUInt32LE(0) !== 0x04034b50) {
        throw new Error(`Cabeçalho local inválido no ZIP para ${safeName}.`)
      }
      const lfhNameLen = lfh.readUInt16LE(26)
      const lfhExtraLen = lfh.readUInt16LE(28)
      const dataStart = entry.localOffset + 30 + lfhNameLen + lfhExtraLen
      if (dataStart + entry.compSize > fileSize) {
        throw new Error(`Dados comprimidos fora dos limites para ${safeName}.`)
      }
      mkdirSync(dirname(destPath), { recursive: true })
      const tmpPath = destPath + '.part'
      let written = 0
      const counter = new Transform({
        transform(chunk, _enc, cb) {
          written += chunk.length
          if (written > maxEntryBytes) {
            cb(new Error(`Arquivo excede limite permitido: ${safeName}`))
            return
          }
          cb(null, chunk)
        },
      })
      try {
        const src = sliceStream(fd, dataStart, entry.compSize)
        const out = createWriteStream(tmpPath)
        if (entry.method === 0) {
          await pipeline(src, counter, out)
        } else {
          await pipeline(src, createInflateRaw(), counter, out)
        }
        if (!overwrite && existsSync(destPath)) {
          try { unlinkSync(tmpPath) } catch {}
          stats.skipped++
        } else {
          renameSync(tmpPath, destPath)
          stats.installed++
          stats.bytesWritten += written
        }
      } catch (err) {
        try { unlinkSync(tmpPath) } catch {}
        throw err
      }
      if (stats.processed % 15 === 0 || stats.processed === stats.total) {
        onProgress?.(stats, safeName)
      }
    }
    return stats
  } finally {
    closeSync(fd)
  }
}
