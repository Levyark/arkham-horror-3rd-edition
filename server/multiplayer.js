import { existsSync, mkdirSync, createWriteStream, renameSync, unlinkSync } from 'node:fs'
import { networkInterfaces } from 'node:os'
import { join, delimiter } from 'node:path'
import { spawn } from 'node:child_process'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

function classifyAddress(name, address) {
  const lname = String(name || '').toLowerCase()
  if (/tailscale|zerotier|radmin|hamachi|wireguard|tun|tap|vpn|wintun/.test(lname)) return 'VPN'
  if (address.startsWith('26.') || address.startsWith('25.')) return 'VPN'
  const m = address.match(/^100\.(\d+)\./)
  if (m && Number(m[1]) >= 64 && Number(m[1]) <= 127) return 'VPN'
  return 'LAN'
}

export function detectLocalAddresses(port) {
  const out = []
  const seen = new Set()
  const nets = networkInterfaces()
  for (const [name, list] of Object.entries(nets)) {
    for (const info of list || []) {
      const fam = info.family === 'IPv4' || info.family === 4
      if (!fam || info.internal || !info.address) continue
      if (info.address.startsWith('169.254.')) continue
      if (seen.has(info.address)) continue
      seen.add(info.address)
      const kind = classifyAddress(name, info.address)
      out.push({
        name,
        address: info.address,
        kind,
        url: `http://${info.address}:${port}`,
      })
    }
  }
  out.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === 'LAN' ? -1 : 1
    return a.address.localeCompare(b.address)
  })
  return out
}

export function findCloudflared(binDir) {
  const exe = process.platform === 'win32' ? 'cloudflared.exe' : 'cloudflared'
  const candidates = []
  if (binDir) candidates.push(join(binDir, exe))
  if (process.platform === 'win32') {
    candidates.push(
      'C:\\Program Files (x86)\\cloudflared\\cloudflared.exe',
      'C:\\Program Files\\cloudflared\\cloudflared.exe',
    )
    if (process.env.LOCALAPPDATA) {
      candidates.push(join(process.env.LOCALAPPDATA, 'Microsoft', 'WinGet', 'Links', 'cloudflared.exe'))
    }
  } else {
    candidates.push('/usr/local/bin/cloudflared', '/opt/homebrew/bin/cloudflared', '/usr/bin/cloudflared')
  }
  for (const dir of String(process.env.PATH || '').split(delimiter)) {
    if (dir) candidates.push(join(dir, exe))
  }
  for (const p of candidates) {
    if (p && existsSync(p)) return p
  }
  return null
}

function cloudflaredDownloadUrl() {
  const base = 'https://github.com/cloudflare/cloudflared/releases/latest/download/'
  if (process.platform === 'win32') {
    return process.arch === 'arm64'
      ? base + 'cloudflared-windows-arm64.exe'
      : base + 'cloudflared-windows-amd64.exe'
  }
  if (process.platform === 'darwin') {
    return process.arch === 'arm64'
      ? base + 'cloudflared-darwin-arm64.tgz'
      : base + 'cloudflared-darwin-amd64.tgz'
  }
  return process.arch === 'arm64'
    ? base + 'cloudflared-linux-arm64'
    : base + 'cloudflared-linux-amd64'
}

export async function installCloudflared(binDir, onProgress) {
  if (process.platform === 'darwin') {
    throw new Error('No macOS, instale com: brew install cloudflared')
  }
  mkdirSync(binDir, { recursive: true })
  const exe = process.platform === 'win32' ? 'cloudflared.exe' : 'cloudflared'
  const dest = join(binDir, exe)
  const tmp = dest + '.tmp'
  const url = cloudflaredDownloadUrl()
  const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(120000) })
  if (!res.ok || !res.body) throw new Error(`Falha no download (HTTP ${res.status}).`)
  const total = Number(res.headers.get('content-length') || 0)
  let received = 0
  const nodeStream = Readable.fromWeb(res.body)
  nodeStream.on('data', chunk => {
    received += chunk.length
    if (total > 0) onProgress?.(Math.min(99, Math.round((received / total) * 100)))
  })
  try {
    await pipeline(nodeStream, createWriteStream(tmp))
    renameSync(tmp, dest)
    if (process.platform !== 'win32') {
      const { chmodSync } = await import('node:fs')
      chmodSync(dest, 0o755)
    }
    onProgress?.(100)
    return dest
  } catch (err) {
    try { unlinkSync(tmp) } catch {}
    throw err
  }
}

export function createMultiplayerManager({
  getPort,
  binDir,
  onLanToggle,
  spawnImpl = spawn,
  installImpl = installCloudflared,
}) {
  let child = null
  const tunnel = {
    status: 'stopped', // stopped | starting | online | error
    url: null,
    error: null,
    startedAt: null,
    recentLog: '',
  }
  const lan = {
    enabled: false,
    addresses: [],
    error: null,
  }
  const cf = {
    installing: false,
    installProgress: 0,
    installError: null,
  }

  function refreshLan() {
    const port = getPort()
    lan.addresses = port ? detectLocalAddresses(port) : []
    return lan.addresses
  }

  function getStatus() {
    const cfPath = findCloudflared(binDir)
    const addrs = refreshLan()
    const lanUrls = lan.enabled ? addrs : []
    const bestPublicOrigin = tunnel.status === 'online' && tunnel.url
      ? tunnel.url
      : (lanUrls[0]?.url || null)
    return {
      port: getPort(),
      tunnel: {
        status: tunnel.status,
        url: tunnel.url,
        error: tunnel.error,
        startedAt: tunnel.startedAt,
      },
      lan: {
        enabled: lan.enabled,
        addresses: addrs,
        activeUrls: lanUrls.map(a => a.url),
        error: lan.error,
      },
      cloudflared: {
        installed: Boolean(cfPath),
        path: cfPath || null,
        installing: cf.installing,
        installProgress: cf.installProgress,
        installError: cf.installError,
        installHint: process.platform === 'win32'
          ? 'winget install Cloudflare.cloudflared'
          : (process.platform === 'darwin' ? 'brew install cloudflared' : 'Instale cloudflared pelo gerenciador de pacotes'),
      },
      bestPublicOrigin,
    }
  }

  async function startTunnel() {
    if (tunnel.status === 'online' && tunnel.url && child) return getStatus()
    if (tunnel.status === 'starting' && child) return getStatus()
    const cfPath = findCloudflared(binDir)
    if (!cfPath) {
      tunnel.status = 'error'
      tunnel.error = 'cloudflared não encontrado neste PC. Clique em "Baixar automaticamente" ou instale via winget.'
      return getStatus()
    }
    const port = getPort()
    if (!port) {
      tunnel.status = 'error'
      tunnel.error = 'Servidor ainda não está ouvindo uma porta.'
      return getStatus()
    }

    stopTunnel()
    tunnel.status = 'starting'
    tunnel.url = null
    tunnel.error = null
    tunnel.recentLog = ''
    tunnel.startedAt = Date.now()

    await new Promise(resolveStart => {
      let settled = false
      const settle = () => { if (!settled) { settled = true; resolveStart() } }
      const timeout = setTimeout(() => {
        if (tunnel.status === 'starting') {
          tunnel.error = 'O túnel demorou para responder. Verifique sua conexão e tente novamente.'
          tunnel.status = 'error'
          stopTunnelProcessOnly()
        }
        settle()
      }, 22000)
      timeout.unref?.()

      try {
        child = spawnImpl(cfPath, ['tunnel', '--url', `http://127.0.0.1:${port}`, '--no-autoupdate'], {
          stdio: ['ignore', 'pipe', 'pipe'],
          windowsHide: true,
        })
      } catch (err) {
        clearTimeout(timeout)
        tunnel.status = 'error'
        tunnel.error = err?.message || 'Falha ao iniciar o cloudflared.'
        child = null
        return settle()
      }

      const proc = child
      const onData = chunk => {
        const text = String(chunk || '')
        tunnel.recentLog = (tunnel.recentLog + text).slice(-2000)
        const match = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i)
        if (match && !tunnel.url) {
          tunnel.url = match[0]
        }
        if (tunnel.url && (
          /Registered tunnel connection/i.test(text) ||
          /Your quick Tunnel has been created/i.test(text)
        )) {
          if (/Registered tunnel connection/i.test(text)) {
            tunnel.status = 'online'
            clearTimeout(timeout)
            settle()
          }
        }
      }

      proc.stdout?.on('data', onData)
      proc.stderr?.on('data', onData)
      proc.on('error', err => {
        if (child !== proc) return
        clearTimeout(timeout)
        tunnel.status = 'error'
        tunnel.error = err?.message || 'Erro ao executar o cloudflared.'
        child = null
        settle()
      })
      proc.on('exit', code => {
        if (child !== proc) return
        clearTimeout(timeout)
        child = null
        if (tunnel.status !== 'stopped') {
          if (tunnel.status === 'starting') {
            tunnel.status = 'error'
            tunnel.error = `Túnel encerrou antes de conectar (código ${code ?? 'desconhecido'}).`
          } else {
            tunnel.status = 'stopped'
            tunnel.url = null
          }
        }
        settle()
      })
    })
    return getStatus()
  }

  function stopTunnelProcessOnly() {
    if (!child) return
    const proc = child
    child = null
    try { proc.kill() } catch {}
  }

  function stopTunnel() {
    tunnel.status = 'stopped'
    tunnel.url = null
    tunnel.error = null
    tunnel.startedAt = null
    stopTunnelProcessOnly()
    return getStatus()
  }

  async function installBinary() {
    if (cf.installing) return getStatus()
    cf.installing = true
    cf.installProgress = 0
    cf.installError = null
    try {
      await installImpl(binDir, pct => { cf.installProgress = pct })
    } catch (err) {
      cf.installError = err?.message || 'Falha ao baixar cloudflared.'
    } finally {
      cf.installing = false
    }
    return getStatus()
  }

  async function toggleLan(enable) {
    lan.error = null
    try {
      const target = Boolean(enable)
      await onLanToggle?.(target, refreshLan())
      lan.enabled = target
    } catch (err) {
      lan.error = err?.message || 'Não foi possível alterar o modo LAN.'
      lan.enabled = false
    }
    return getStatus()
  }

  function shutdown() {
    stopTunnel()
    if (lan.enabled) {
      try { onLanToggle?.(false, []) } catch {}
      lan.enabled = false
    }
  }

  return {
    getStatus,
    startTunnel,
    stopTunnel,
    installBinary,
    toggleLan,
    shutdown,
  }
}
