// Gestão de artes próprias (BYOA), multiplayer nativo (túnel 1-clique, LAN/VPN, QR Code)
// e guia passo a passo para o anfitrião local.

// --- Gerador compacto de QR Code SVG offline (ISO/IEC 18004, modo Byte, nível L, v1–v8) ---
const QR_EXP = new Uint8Array(512)
const QR_LOG = new Uint8Array(256)
for (let i = 0, x = 1; i < 255; i++) {
  QR_EXP[i] = x
  QR_EXP[i + 255] = x
  QR_LOG[x] = i
  x = (x << 1) ^ (x & 128 ? 0x11d : 0)
}
const gfMul = (a, b) => (a && b ? QR_EXP[QR_LOG[a] + QR_LOG[b]] : 0)
const rsPoly = degree => {
  let p = [1]
  for (let i = 0; i < degree; i++) {
    const next = new Array(p.length + 1).fill(0)
    const root = QR_EXP[i]
    for (let j = 0; j < p.length; j++) {
      next[j] ^= p[j]
      next[j + 1] ^= gfMul(p[j], root)
    }
    p = next
  }
  return p
}
const rsEncode = (data, ecLen) => {
  const gen = rsPoly(ecLen)
  const buf = new Uint8Array(data.length + ecLen)
  buf.set(data)
  for (let i = 0; i < data.length; i++) {
    const coef = buf[i]
    if (!coef) continue
    for (let j = 1; j < gen.length; j++) buf[i + j] ^= gfMul(gen[j], coef)
  }
  return buf.slice(data.length)
}
// [versão, tamanho, blocos, dados/bloco, ec/bloco, alinhamentos, versionBits]
const QR_SPECS = [
  [1, 21, 1, 19, 7, [], 0],
  [2, 25, 1, 34, 10, [6, 18], 0],
  [3, 29, 1, 55, 15, [6, 22], 0],
  [4, 33, 1, 80, 20, [6, 26], 0],
  [5, 37, 1, 108, 26, [6, 30], 0],
  [6, 41, 2, 68, 18, [6, 34], 0],
  [7, 45, 2, 78, 20, [6, 22, 38], 0x07c94],
  [8, 49, 2, 97, 24, [6, 24, 42], 0x085bc],
]
const qrFormatBits = mask => {
  const data = (0b01 << 3) | mask // EC level L = 01
  let d = data << 10
  for (let i = 14; i >= 10; i--) if ((d >> i) & 1) d ^= 0x537 << (i - 10)
  return ((data << 10) | d) ^ 0x5412
}
const qrMask = (m, r, c) => [
  (r + c) % 2 === 0,
  r % 2 === 0,
  c % 3 === 0,
  (r + c) % 3 === 0,
  (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
  ((r * c) % 2) + ((r * c) % 3) === 0,
  (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
  (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
][m]

export function qrSvg(text, size = 180) {
  const bytes = new TextEncoder().encode(String(text || ''))
  const spec = QR_SPECS.find(([, , blocks, dpb]) => bytes.length + 2 <= blocks * dpb)
  if (!spec) return ''
  const [, n, blocks, dpb, epb, aligns, verBits] = spec
  const totalData = blocks * dpb
  const bits = []
  const pushBits = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1) }
  pushBits(0b0100, 4) // Byte mode
  pushBits(bytes.length, 8) // Versões 1–9 usam 8 bits de tamanho
  for (const b of bytes) pushBits(b, 8)
  const cap = totalData * 8
  for (let i = 0; i < 4 && bits.length < cap; i++) bits.push(0)
  while (bits.length % 8) bits.push(0)
  const data = []
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0
    for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j]
    data.push(v)
  }
  const pads = [0xec, 0x11]
  for (let i = 0; data.length < totalData; i++) data.push(pads[i % 2])
  const dBlocks = [], eBlocks = []
  for (let b = 0; b < blocks; b++) {
    const slice = data.slice(b * dpb, (b + 1) * dpb)
    dBlocks.push(slice)
    eBlocks.push(rsEncode(slice, epb))
  }
  const stream = []
  for (let i = 0; i < dpb; i++) for (const bl of dBlocks) stream.push(bl[i])
  for (let i = 0; i < epb; i++) for (const bl of eBlocks) stream.push(bl[i])

  const makeMatrix = mask => {
    const mat = Array.from({ length: n }, () => new Int8Array(n).fill(-1))
    const fixed = Array.from({ length: n }, () => new Uint8Array(n))
    const set = (r, c, v, isFix = true) => {
      if (r < 0 || c < 0 || r >= n || c >= n) return
      mat[r][c] = v ? 1 : 0
      if (isFix) fixed[r][c] = 1
    }
    const finder = (r0, c0) => {
      for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
        const inside = r >= 0 && r <= 6 && c >= 0 && c <= 6
        const dark = inside && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4))
        set(r0 + r, c0 + c, dark)
      }
    }
    finder(0, 0); finder(0, n - 7); finder(n - 7, 0)
    for (let i = 8; i < n - 8; i++) {
      set(6, i, i % 2 === 0)
      set(i, 6, i % 2 === 0)
    }
    for (const r of aligns) for (const c of aligns) {
      if ((r === 6 && c === 6) || (r === 6 && c === n - 7) || (r === n - 7 && c === 6)) continue
      for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
        set(r + dr, c + dc, Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0))
      }
    }
    set(n - 8, 8, 1) // módulo escuro fixo
    const fmt = qrFormatBits(mask)
    for (let i = 0; i <= 5; i++) set(8, i, (fmt >> i) & 1)
    set(8, 7, (fmt >> 6) & 1); set(8, 8, (fmt >> 7) & 1); set(7, 8, (fmt >> 8) & 1)
    for (let i = 9; i < 15; i++) set(14 - i, 8, (fmt >> i) & 1)
    for (let i = 0; i < 8; i++) set(8, n - 1 - i, (fmt >> i) & 1)
    for (let i = 8; i < 15; i++) set(n - 15 + i, 8, (fmt >> i) & 1)
    if (verBits) {
      for (let i = 0; i < 18; i++) {
        const bit = (verBits >> i) & 1
        set(Math.floor(i / 3), n - 11 + (i % 3), bit)
        set(n - 11 + (i % 3), Math.floor(i / 3), bit)
      }
    }
    // Preencher dados em zigue-zague
    let bitIdx = 0
    for (let col = n - 1; col >= 1; col -= 2) {
      if (col === 6) col--
      const up = ((n - 1 - col) >> 1) % 2 === 0
      for (let step = 0; step < n; step++) {
        const r = up ? n - 1 - step : step
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc
          if (fixed[r][c]) continue
          const b = bitIdx < stream.length * 8 ? (stream[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1 : 0
          bitIdx++
          mat[r][c] = b ^ (qrMask(mask, r, c) ? 1 : 0)
        }
      }
    }
    return mat
  }

  let best = null, bestScore = Infinity
  for (let m = 0; m < 8; m++) {
    const mat = makeMatrix(m)
    let score = 0
    for (let r = 0; r < n; r++) {
      let run = 1
      for (let c = 1; c < n; c++) {
        if (mat[r][c] === mat[r][c - 1]) run++
        else { if (run >= 5) score += run - 2; run = 1 }
      }
      if (run >= 5) score += run - 2
    }
    for (let c = 0; c < n; c++) {
      let run = 1
      for (let r = 1; r < n; r++) {
        if (mat[r][c] === mat[r - 1][c]) run++
        else { if (run >= 5) score += run - 2; run = 1 }
      }
      if (run >= 5) score += run - 2
    }
    if (score < bestScore) { bestScore = score; best = mat }
  }
  const quiet = 2
  const vb = n + quiet * 2
  let path = ''
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (best[r][c]) path += `M${c + quiet},${r + quiet}h1v1h-1z`
    }
  }
  return `<svg class="qrSvg" width="${size}" height="${size}" viewBox="0 0 ${vb} ${vb}" role="img" aria-label="QR Code do convite"><rect width="${vb}" height="${vb}" fill="#f7eed8"/><path d="${path}" fill="#111d20"/></svg>`
}

const fileToBase64 = file => new Promise((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => {
    const s = String(reader.result || '')
    const i = s.indexOf(',')
    resolve(i === -1 ? s : s.slice(i + 1))
  }
  reader.onerror = () => reject(new Error('Falha ao ler ' + file.name))
  reader.readAsDataURL(file)
})

const formatDate = ms => {
  if (!ms) return ''
  try { return new Date(ms).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) } catch { return '' }
}

export function createSetup({ esc, btn, warn, onOpen, onRefresh, onArtUpdated, onRejoin, getGame, isHostSeat }) {
  const state = {
    status: { artVersion: 0, ready: false, percent: 0, present: 0, total: 0, missing: 0, hasCoreBoard: false, categories: [], isHostClient: false },
    host: null,
    rooms: [],
    manifest: null,
    category: '',
    query: '',
    missingOnly: false,
    overwrite: true,
    friendsTab: 'internet',
    activeJob: null,
    uploadText: '',
    uploadPct: 0,
    busy: false,
    rejoinLink: null,
    qrUrl: '',
    pollTimer: null,
  }

  const fetchJSON = async (url, opts) => {
    const r = await fetch(url, opts)
    const data = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(data.error || `Erro HTTP ${r.status}`)
    return data
  }

  async function refreshStatus() {
    try {
      const s = await fetchJSON('/api/assets/status')
      const changed = state.status.artVersion && s.artVersion !== state.status.artVersion
      state.status = s
      if (changed) onArtUpdated?.(s.artVersion)
      if (s.isHostClient) {
        try { state.host = await fetchJSON('/api/host/status') } catch {}
      }
      return s
    } catch {
      return state.status
    }
  }

  async function refreshManifest() {
    if (!state.status.isHostClient) return
    const qs = new URLSearchParams({
      category: state.category,
      query: state.query,
      missing: state.missingOnly ? '1' : '0',
      limit: '120',
    })
    try {
      const m = await fetchJSON('/api/assets/manifest?' + qs.toString())
      state.manifest = m
      state.status = { ...state.status, ...m.summary }
    } catch (e) { warn(e.message) }
  }

  async function refreshRooms() {
    if (!state.status.isHostClient) return
    try {
      const data = await fetchJSON('/api/host/rooms')
      state.rooms = data.rooms || []
    } catch {}
  }

  async function refreshHost() {
    if (!state.status.isHostClient) return
    try {
      state.host = await fetchJSON('/api/host/status')
    } catch (e) { warn(e.message) }
  }

  const bestInviteUrl = roomCode => {
    const origin = state.host?.bestPublicOrigin || location.origin
    return roomCode ? `${origin}/#${roomCode}` : origin
  }

  const hostBadgeHtml = () => {
    if (!state.status.isHostClient) return ''
    const h = state.host
    if (h?.tunnel?.status === 'online' && h.tunnel.url) {
      return `<span class="netBadge online">🟢 Online para amigos</span>`
    }
    if (h?.lan?.enabled && h.lan.activeUrls?.length) {
      return `<span class="netBadge lan">🔵 Rede local ativa</span>`
    }
    return `<span class="netBadge local">⚫ Apenas neste PC</span>`
  }

  function renderHomeHub() {
    const s = state.status
    if (!s.isHostClient) {
      return `<div class="homeHub remote"><div><small>Conectado à mesa do anfitrião</small><strong>${s.percent}% das artes prontas</strong></div>${btn('open', '❓ Como jogar', 'onboarding')}</div>`
    }
    const artCls = s.ready ? 'ok' : (s.present > 0 ? 'partial' : 'empty')
    const artLabel = s.ready
      ? `Artes: ${s.present}/${s.total} · Prontas!`
      : (s.present > 0 ? `Artes: ${s.present}/${s.total} (${s.percent}%)` : 'Nenhuma arte enviada ainda')
    return `<section class="homeHub ${artCls}" aria-label="Configuração rápida">
      <div class="hubTop">
        <div>
          <small>CONFIGURAÇÃO DESTE PC</small>
          <strong>${esc(artLabel)}</strong>
          ${s.ready ? '' : '<small>Envie seu .zip ou pasta de imagens para liberar o visual completo.</small>'}
        </div>
        ${hostBadgeHtml()}
      </div>
      <div class="progressBar" aria-hidden="true"><i style="width:${Math.max(0, Math.min(100, s.percent))}%"></i></div>
      <div class="hubActions">
        ${btn('open', '📦 Gerenciar Artes', 'assets', s.ready ? '' : 'primary')}
        ${btn('open', '🌐 Jogar com Amigos', 'friends')}
        ${btn('open', '❓ Como começar', 'onboarding')}
      </div>
    </section>`
  }

  function renderAssetsPanel() {
    const s = state.status
    if (!s.isHostClient) {
      return ['Gerenciar Artes', `<p>O envio e a troca de artes ficam disponíveis apenas no computador anfitrião (<code>http://127.0.0.1</code>).</p>`]
    }
    const cats = (s.categories || []).map(c => {
      const pct = c.total ? Math.round((c.present / c.total) * 100) : 0
      const active = state.category === c.id ? 'active' : ''
      const countTxt = c.id === 'miniaturas' ? `${c.present} arquivo(s)` : `${c.present}/${c.total}`
      return `<button type="button" class="catCard ${active}" data-setup="cat" data-v="${esc(c.id)}">
        <div class="catHead"><b>${esc(c.label)}</b><small>${esc(countTxt)}${c.optional ? ' · opcional' : ''}</small></div>
        <div class="progressBar slim"><i style="width:${pct}%"></i></div>
      </button>`
    }).join('')

    const jobHtml = state.activeJob || state.busy ? `
      <div class="uploadProgress" role="status">
        <div class="catHead"><strong>${esc(state.uploadText || 'Processando artes…')}</strong><b>${state.uploadPct}%</b></div>
        <div class="progressBar"><i style="width:${Math.max(2, state.uploadPct)}%"></i></div>
        ${state.activeJob?.current ? `<small class="monoClip">${esc(state.activeJob.current)}</small>` : ''}
      </div>` : ''

    const items = state.manifest?.items || []
    const itemRows = items.map(item => `
      <div class="assetRow ${item.present ? 'ok' : 'miss'}">
        <span class="assetMark" title="${item.present ? 'Instalada' : 'Ausente'}">${item.present ? '✓' : '○'}</span>
        <div>
          <b>${esc(item.label)}</b>
          <small>${esc(item.filename)}${item.aliases?.length ? ' · alias: ' + esc(item.aliases[0]) : ''}${item.optional ? ' · opcional' : ''}</small>
        </div>
        <button type="button" data-setup="replace" data-v="${esc(item.id)}">Trocar arte</button>
      </div>`).join('')

    return ['📦 Gerenciar Artes', `<div class="setupView">
      <div class="setupHero">
        <div>
          <small>Cobertura essencial</small>
          <h3>${s.present} / ${s.total} artes (${s.percent}%)</h3>
          <small>${s.ready ? 'Tudo pronto! Você pode trocar qualquer arte individual abaixo.' : `Faltam ${s.missing} artes essenciais. Sem elas, o tabuleiro usa blocos simples.`}</small>
        </div>
        <div class="row">
          <a class="btnLink" href="/api/assets/guide" download>Baixar guia (.txt)</a>
          <a class="btnLink" href="/api/assets/guide?format=json" download>Manifesto (.json)</a>
        </div>
      </div>

      <div class="dropzone" id="artDropzone">
        <strong>Arraste aqui seu arquivo <code>.zip</code>, pasta ou imagens</strong>
        <small>Aceita pacotes prontos (<code>art/</code>, <code>cards/</code>, <code>docs/</code>, <code>models/</code>), imagens soltas ou aliases <code>tts-ID-Face</code>.</small>
        <div class="row">
          <button type="button" class="primary" data-setup="pickZip" ${state.busy ? 'disabled' : ''}>Selecionar .zip</button>
          <button type="button" data-setup="pickFolder" ${state.busy ? 'disabled' : ''}>Selecionar pasta</button>
          <button type="button" data-setup="pickFiles" ${state.busy ? 'disabled' : ''}>Imagens soltas</button>
        </div>
        <label class="check compact"><input type="checkbox" id="artOverwrite" ${state.overwrite ? 'checked' : ''}> Substituir artes já enviadas</label>
        <input type="file" id="artZipInput" accept=".zip,application/zip" hidden>
        <input type="file" id="artFolderInput" webkitdirectory multiple hidden>
        <input type="file" id="artFilesInput" accept=".webp,.png,.jpg,.jpeg,.obj,.glb,.pdf" multiple hidden>
        <input type="file" id="artReplaceInput" accept=".webp,.png,.jpg,.jpeg,.obj,.glb,.pdf" hidden>
      </div>

      ${jobHtml}

      <details class="localFolderBox">
        <summary>Importar direto de uma pasta neste PC (sem upload)</summary>
        <div class="row">
          <input id="artFolderPath" placeholder="Ex.: C:\\Jogos\\arkham-web-artes">
          <button type="button" data-setup="importFolder" ${state.busy ? 'disabled' : ''}>Importar</button>
        </div>
      </details>

      <div class="catGrid">${cats}</div>

      <div class="assetFilter">
        <input id="artQuery" placeholder="Buscar carta, investigador, bem ou arquivo…" value="${esc(state.query)}">
        <label class="check compact"><input type="checkbox" id="artMissingOnly" ${state.missingOnly ? 'checked' : ''}> Só ausentes</label>
        ${state.category ? `<button type="button" data-setup="cat" data-v="">Todas</button>` : ''}
      </div>

      <div class="assetList">${itemRows || '<p>Nenhum item corresponde ao filtro. Clique em uma categoria ou clique em Reescanear.</p>'}</div>
      ${state.manifest && state.manifest.total > items.length ? `<small>Mostrando ${items.length} de ${state.manifest.total}. Use a busca para filtrar.</small>` : ''}

      <div class="row setupFoot">
        <button type="button" data-setup="rescan">Reescanear</button>
        <button type="button" data-setup="clearPack" class="dangerBtn">Limpar pacote enviado</button>
        ${btn('open', '❓ Como preparar artes', 'onboarding')}
      </div>
    </div>`]
  }

  function renderFriendsPanel() {
    const g = getGame()
    const roomCode = g?.table || g?.status === 'lobby' ? g.code : ''
    if (!state.status.isHostClient) {
      const link = bestInviteUrl(roomCode)
      return ['🌐 Jogar com Amigos', `<div class="setupView">
        <p>Convide seus amigos usando o link abaixo:</p>
        <div class="linkBox"><code>${esc(link)}</code><button type="button" class="primary" data-setup="copy" data-v="${esc(link)}">Copiar</button></div>
        <div class="qrWrap">${qrSvg(link, 190)}</div>
      </div>`]
    }
    const h = state.host || { tunnel: { status: 'stopped' }, lan: { enabled: false, addresses: [], activeUrls: [] }, cloudflared: { installed: false } }
    const tab = state.friendsTab
    const tabs = `<div class="statsTabs">
      <button type="button" data-setup="ftab" data-v="internet" class="${tab === 'internet' ? 'active' : ''}">🌐 Internet (1 clique)</button>
      <button type="button" data-setup="ftab" data-v="lan" class="${tab === 'lan' ? 'active' : ''}">🏠 Rede Local / VPN</button>
      ${roomCode ? `<button type="button" data-setup="ftab" data-v="rejoin" class="${tab === 'rejoin' ? 'active' : ''}">🔑 Reconectar Amigos</button>` : ''}
    </div>`

    let body = ''
    if (tab === 'internet') {
      const tun = h.tunnel || {}
      const cf = h.cloudflared || {}
      const activeUrl = tun.status === 'online' && tun.url ? (roomCode ? `${tun.url}/#${roomCode}` : tun.url) : ''
      body = `<div class="setupSection">
        <div class="setupHero">
          <div>
            <small>Túnel público Cloudflare (sem configurar roteador)</small>
            <h3>${tun.status === 'online' ? '🟢 Online para amigos' : tun.status === 'starting' ? '⏳ Conectando túnel…' : tun.status === 'error' ? '⚠ Erro ao conectar' : '⚫ Desligado'}</h3>
            ${tun.error ? `<small class="warnText">${esc(tun.error)}</small>` : '<small>Seus amigos abrem o link direto no navegador ou celular. O túnel fecha quando você encerrar o jogo.</small>'}
          </div>
          <div class="row">
            ${tun.status === 'online' || tun.status === 'starting'
              ? `<button type="button" data-setup="tunnelStop" class="dangerBtn">Encerrar túnel</button>`
              : cf.installed
                ? `<button type="button" class="primary" data-setup="tunnelStart">Abrir para amigos (Internet)</button>`
                : `<button type="button" class="primary" data-setup="installCf" ${cf.installing ? 'disabled' : ''}>${cf.installing ? `Baixando… ${cf.installProgress}%` : 'Baixar cloudflared automaticamente'}</button>`}
          </div>
        </div>
        ${!cf.installed ? `<p class="cautionText">O auxiliar gratuito <code>cloudflared</code> ainda não está instalado. Clique no botão acima para baixar automaticamente em <code>private/bin/</code> ou instale via terminal com: <code>${esc(cf.installHint || 'winget install Cloudflare.cloudflared')}</code>.</p>` : ''}
        ${cf.installError ? `<p class="warnText">${esc(cf.installError)}</p>` : ''}
        ${activeUrl ? `
          <div class="linkBox"><code>${esc(activeUrl)}</code><button type="button" class="primary" data-setup="copy" data-v="${esc(activeUrl)}">Copiar convite</button></div>
          <div class="qrWrap">${qrSvg(activeUrl, 200)}<small>Seus amigos no celular podem escanear este QR Code para entrar${roomCode ? ' direto na sala ' + esc(roomCode) : ''}.</small></div>
        ` : `<p>Quando o túnel estiver ligado, o link e o QR Code aparecem aqui — e o botão <b>Copiar convite</b> da sala passa a usar esse link automaticamente.</p>`}
      </div>`
    } else if (tab === 'lan') {
      const lan = h.lan || { enabled: false, addresses: [] }
      const addrRows = (lan.addresses || []).map(a => {
        const full = roomCode ? `${a.url}/#${roomCode}` : a.url
        return `<div class="assetRow ${lan.enabled ? 'ok' : ''}">
          <span class="assetMark">${esc(a.kind)}</span>
          <div><b>${esc(full)}</b><small>${esc(a.name)}${a.kind === 'VPN' ? ' · VPN gamer (Radmin/Tailscale/ZeroTier)' : ' · Wi-Fi / Cabo'}</small></div>
          <div class="row compactRow">
            ${lan.enabled ? `<button type="button" data-setup="qr" data-v="${esc(full)}">QR</button><button type="button" class="primary" data-setup="copy" data-v="${esc(full)}">Copiar</button>` : '<small>Ative acima</small>'}
          </div>
        </div>`
      }).join('')
      body = `<div class="setupSection">
        <div class="setupHero">
          <div>
            <small>Mesmo Wi-Fi, cabo ou VPN (Radmin / Tailscale / ZeroTier)</small>
            <h3>${lan.enabled ? '🔵 Aberto na Rede Local / VPN' : '⚫ Apenas neste computador'}</h3>
            ${lan.error ? `<small class="warnText">${esc(lan.error)}</small>` : '<small>Ligar aqui libera acesso apenas para quem está na mesma rede ou VPN. Se o Windows pedir permissão do Firewall, marque "Redes Privadas".</small>'}
          </div>
          <button type="button" class="${lan.enabled ? 'dangerBtn' : 'primary'}" data-setup="lanToggle" data-v="${lan.enabled ? '0' : '1'}">${lan.enabled ? 'Fechar Rede Local' : 'Abrir na Rede Local'}</button>
        </div>
        <div class="assetList">${addrRows || '<p>Nenhuma interface de rede local detectada.</p>'}</div>
        ${state.qrUrl && lan.enabled ? `<div class="qrWrap">${qrSvg(state.qrUrl, 190)}<small>${esc(state.qrUrl)}</small></div>` : ''}
      </div>`
    } else if (tab === 'rejoin' && roomCode) {
      const seats = (g.players || []).map((p, seat) => `
        <div class="assetRow ok">
          <span class="assetMark">#${seat + 1}</span>
          <div><b>${esc(p.name)}</b><small>${g.online?.includes(seat) ? '🟢 online' : '⚪ ausente'}${seat === 0 ? ' · anfitrião' : ''}</small></div>
          <button type="button" class="${seat === 0 ? '' : 'primary'}" data-setup="rejoin" data-v="${seat}">Gerar link de reconexão</button>
        </div>`).join('')
      const linkBox = state.rejoinLink ? `
        <div class="rejoinResult">
          <small>Link de uso único (expira em 15 minutos) para <b>${esc(state.rejoinLink.playerName)}</b>:</small>
          <div class="linkBox"><code>${esc(state.rejoinLink.url)}</code><button type="button" class="primary" data-setup="copy" data-v="${esc(state.rejoinLink.url)}">Copiar</button></div>
          <div class="qrWrap">${qrSvg(state.rejoinLink.url, 180)}<small>Ao abrir este link, o amigo volta direto na partida sem perder nada — mesmo em outro navegador ou link novo!</small></div>
        </div>` : ''
      body = `<div class="setupSection">
        <p>Se um amigo perdeu a aba, trocou de celular ou o link do túnel mudou, gere um <b>link de reconexão de uso único</b> para ele voltar exatamente ao mesmo investigador.</p>
        <div class="assetList">${seats}</div>
        ${linkBox}
      </div>`
    }

    return ['🌐 Jogar com Amigos', `<div class="setupView">${tabs}${body}</div>`]
  }

  function renderOnboardingPanel() {
    return ['❓ Como começar (3 passos)', `<div class="setupView guideSteps">
      <section class="stepCard">
        <span class="stepNum">1</span>
        <div>
          <h3>Carregue suas próprias artes</h3>
          <p>O repositório no GitHub contém apenas o código do motor (sem imagens protegidas). Em <b>Gerenciar Artes</b>, arraste o seu <code>.zip</code>, selecione uma pasta pronta ou troque qualquer carta individualmente. As imagens entram na hora, sem reiniciar o servidor.</p>
          <p><small><b>Pacotes recomendados:</b> Essenciais 2D + 13 cenários (WebP), Manuais PDF (opcional) e Miniaturas 3D (opcional).</small></p>
        </div>
      </section>
      <section class="stepCard">
        <span class="stepNum">2</span>
        <div>
          <h3>Crie ou retome uma sala</h3>
          <p>Escolha um dos <b>13 cenários</b> (Jogo Base + Calada da Noite + Sob Ondas Tenebrosas + Segredos da Ordem), selecione os investigadores e inicie a partida. O progresso é salvo automaticamente no SQLite local (<code>private/rooms.sqlite</code>).</p>
        </div>
      </section>
      <section class="stepCard">
        <span class="stepNum">3</span>
        <div>
          <h3>Jogue em grupo com amigos</h3>
          <p>Abra <b>Jogar com Amigos</b> e escolha:</p>
          <ul>
            <li><b>Internet (1 clique):</b> ativa um link <code>https://...trycloudflare.com</code> e um QR Code para celular, sem mexer no roteador.</li>
            <li><b>Rede Local / VPN:</b> ideal para Wi-Fi da casa, Radmin VPN, Tailscale ou ZeroTier.</li>
            <li><b>Se o link mudar ou alguém fechar a aba:</b> use a aba <b>Reconectar Amigos</b> para gerar um link de uso único — zero Console / F12!</li>
          </ul>
        </div>
      </section>
      <div class="row">
        ${state.status.isHostClient ? btn('open', '📦 Ir para Gerenciar Artes', 'assets', 'primary') + btn('open', '🌐 Abrir Jogar com Amigos', 'friends') : ''}
        <a class="btnLink" href="/api/assets/guide" download>Baixar guia de nomes (.txt)</a>
      </div>
    </div>`]
  }

  function renderResumeExtras(savedEntriesHtml) {
    const hostRooms = state.status.isHostClient && state.rooms.length ? `
      <div class="setupSection">
        <h3>Salas salvas neste PC</h3>
        <small>Mesmo que você limpe o cache ou troque de navegador, pode reabrir qualquer sala salva aqui:</small>
        <div class="assetList">${state.rooms.map(r => `
          <div class="assetRow">
            <span class="assetMark">${esc(r.code.slice(0, 4))}</span>
            <div>
              <b>Sala ${esc(r.code)} · ${esc(r.status === 'game' ? 'Em andamento' : r.status)}</b>
              <small>Rodada ${r.round} · ${(r.players || []).map(p => esc(p.name)).join(', ')} · ${esc(formatDate(r.updated))}</small>
            </div>
            <button type="button" class="primary" data-setup="reopen" data-v="${esc(r.code)}">Reabrir</button>
          </div>`).join('')}</div>
      </div>` : ''
    const backup = `<details class="localFolderBox">
      <summary>Backup de acessos deste navegador</summary>
      <small>Exporte ou importe os códigos de acesso salvos no seu navegador (útil ao trocar de PC ou navegador).</small>
      <div class="row">
        <button type="button" data-setup="exportSessions">Exportar JSON</button>
        <button type="button" data-setup="importSessions">Importar JSON</button>
        <input type="file" id="sessionImportInput" accept=".json,application/json" hidden>
      </div>
    </details>`
    return (savedEntriesHtml || '<p>Ainda não há salas neste navegador.</p>') + hostRooms + backup
  }

  function stopPolling() {
    if (state.pollTimer) { clearInterval(state.pollTimer); state.pollTimer = null }
  }

  function pollJob(jobId) {
    stopPolling()
    state.busy = true
    state.pollTimer = setInterval(async () => {
      try {
        const job = await fetchJSON('/api/assets/job/' + encodeURIComponent(jobId))
        state.activeJob = job
        state.uploadPct = job.total ? Math.round((job.processed / job.total) * 100) : 5
        state.uploadText = job.state === 'done'
          ? `Concluído! ${job.installed} instalada(s), ${job.skipped} mantida(s), ${job.ignored} ignorada(s).`
          : `Processando ${job.processed}/${job.total || '?'}… (${job.installed} instaladas)`
        if (job.state === 'done') {
          stopPolling()
          state.busy = false
          state.uploadPct = 100
          if (job.summary) state.status = { ...state.status, ...job.summary }
          onArtUpdated?.(job.artVersion)
          await refreshManifest()
          warn(state.uploadText)
          onRefresh?.()
        } else if (job.state === 'error') {
          stopPolling()
          state.busy = false
          warn(job.error || 'Erro ao processar pacote.')
          onRefresh?.()
        } else {
          onRefresh?.()
        }
      } catch (e) {
        stopPolling()
        state.busy = false
        warn(e.message)
        onRefresh?.()
      }
    }, 350)
  }

  async function uploadZipFile(file) {
    if (!file) return
    state.busy = true
    state.uploadText = `Enviando ${file.name}…`
    state.uploadPct = 1
    state.activeJob = null
    onRefresh?.()
    try {
      const qs = `?overwrite=${state.overwrite ? '1' : '0'}`
      const data = await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest()
        xhr.open('POST', '/api/assets/upload-zip' + qs)
        xhr.setRequestHeader('Content-Type', 'application/zip')
        xhr.upload.onprogress = ev => {
          if (ev.lengthComputable) {
            state.uploadPct = Math.max(1, Math.min(99, Math.round((ev.loaded / ev.total) * 100)))
            state.uploadText = `Enviando ${file.name}… (${state.uploadPct}%)`
            const bar = document.querySelector('.uploadProgress i')
            const txt = document.querySelector('.uploadProgress strong')
            const num = document.querySelector('.uploadProgress b')
            if (bar) bar.style.width = state.uploadPct + '%'
            if (txt) txt.textContent = state.uploadText
            if (num) num.textContent = state.uploadPct + '%'
          }
        }
        xhr.onload = () => {
          try {
            const json = JSON.parse(xhr.responseText || '{}')
            if (xhr.status >= 200 && xhr.status < 300) resolve(json)
            else reject(new Error(json.error || `HTTP ${xhr.status}`))
          } catch { reject(new Error(`HTTP ${xhr.status}`)) }
        }
        xhr.onerror = () => reject(new Error('Falha de rede no envio do ZIP.'))
        xhr.send(file)
      })
      state.activeJob = data.job
      pollJob(data.jobId)
    } catch (e) {
      state.busy = false
      warn(e.message)
      onRefresh?.()
    }
  }

  async function uploadBatchFiles(fileList, targetId = null) {
    const arr = [...(fileList || [])]
    if (!arr.length) return
    if (arr.length === 1 && /\.zip$/i.test(arr[0].name) && !targetId) {
      return uploadZipFile(arr[0])
    }
    state.busy = true
    state.activeJob = null
    let installed = 0, skipped = 0, ignored = 0
    const chunkSize = targetId ? 1 : 12
    try {
      for (let i = 0; i < arr.length; i += chunkSize) {
        const slice = arr.slice(i, i + chunkSize)
        const payload = []
        for (const f of slice) {
          const name = f.webkitRelativePath || f.name
          const dataBase64 = await fileToBase64(f)
          payload.push({ name, dataBase64, ...(targetId ? { targetId } : {}) })
        }
        const res = await fetchJSON('/api/assets/upload-batch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ overwrite: state.overwrite || Boolean(targetId), files: payload }),
        })
        installed += res.installed || 0
        skipped += res.skipped || 0
        ignored += res.ignored || 0
        state.status = { ...state.status, ...res.summary }
        state.uploadPct = Math.round((Math.min(arr.length, i + slice.length) / arr.length) * 100)
        state.uploadText = `Enviando ${Math.min(arr.length, i + slice.length)}/${arr.length}… (${installed} instaladas)`
        onRefresh?.()
      }
      state.busy = false
      onArtUpdated?.(state.status.artVersion)
      await refreshManifest()
      warn(`Concluído! ${installed} instalada(s), ${skipped} mantida(s), ${ignored} ignorada(s).`)
      onRefresh?.()
    } catch (e) {
      state.busy = false
      warn(e.message)
      onRefresh?.()
    }
  }

  let replaceTarget = null

  async function handleClick(ev) {
    const b = ev.target.closest('[data-setup]')
    if (!b) return false
    const act = b.dataset.setup
    const v = b.dataset.v || ''
    if (act === 'pickZip') { document.getElementById('artZipInput')?.click(); return true }
    if (act === 'pickFolder') { document.getElementById('artFolderInput')?.click(); return true }
    if (act === 'pickFiles') { document.getElementById('artFilesInput')?.click(); return true }
    if (act === 'replace') {
      replaceTarget = v
      document.getElementById('artReplaceInput')?.click()
      return true
    }
    if (act === 'cat') {
      state.category = state.category === v ? '' : v
      await refreshManifest()
      onRefresh?.()
      return true
    }
    if (act === 'importFolder') {
      const path = document.getElementById('artFolderPath')?.value?.trim()
      if (!path) { warn('Informe o caminho da pasta no PC.'); return true }
      try {
        const data = await fetchJSON('/api/assets/import-folder', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ path, overwrite: state.overwrite }),
        })
        state.activeJob = data.job
        pollJob(data.jobId)
        onRefresh?.()
      } catch (e) { warn(e.message) }
      return true
    }
    if (act === 'rescan') {
      const r = await fetchJSON('/api/assets/rescan', { method: 'POST' })
      state.status = { ...state.status, ...r.summary }
      onArtUpdated?.(r.artVersion)
      await refreshManifest()
      warn('Lista de artes atualizada.')
      onRefresh?.()
      return true
    }
    if (act === 'clearPack') {
      if (!confirm('Remover apenas as artes enviadas em private/art-pack/? As pastas originais não são apagadas.')) return true
      const r = await fetchJSON('/api/assets/clear', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
      state.status = { ...state.status, ...r.summary }
      onArtUpdated?.(r.artVersion)
      await refreshManifest()
      warn('Pacote enviado limpo.')
      onRefresh?.()
      return true
    }
    if (act === 'ftab') { state.friendsTab = v; onRefresh?.(); return true }
    if (act === 'copy') {
      try { await navigator.clipboard.writeText(v); warn('Link copiado!') }
      catch { prompt('Copie o link:', v) }
      return true
    }
    if (act === 'qr') { state.qrUrl = v; onRefresh?.(); return true }
    if (act === 'tunnelStart') {
      warn('Iniciando túnel Cloudflare…')
      try {
        state.host = await fetchJSON('/api/host/tunnel/start', { method: 'POST' })
        if (state.host.tunnel?.status === 'online') warn('Túnel público online!')
        else if (state.host.tunnel?.error) warn(state.host.tunnel.error)
      } catch (e) { warn(e.message) }
      onRefresh?.()
      return true
    }
    if (act === 'tunnelStop') {
      try { state.host = await fetchJSON('/api/host/tunnel/stop', { method: 'POST' }); warn('Túnel encerrado.') }
      catch (e) { warn(e.message) }
      onRefresh?.()
      return true
    }
    if (act === 'installCf') {
      warn('Baixando cloudflared oficial… aguarde.')
      try {
        state.host = await fetchJSON('/api/host/install-cloudflared', { method: 'POST' })
        if (state.host.cloudflared?.installed) warn('cloudflared instalado!')
        else if (state.host.cloudflared?.installError) warn(state.host.cloudflared.installError)
      } catch (e) { warn(e.message) }
      onRefresh?.()
      return true
    }
    if (act === 'lanToggle') {
      try {
        state.host = await fetchJSON('/api/host/lan/toggle', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ enabled: v === '1' }),
        })
        warn(state.host.lan?.enabled ? 'Rede local / VPN aberta!' : 'Rede local fechada.')
      } catch (e) { warn(e.message) }
      onRefresh?.()
      return true
    }
    if (act === 'rejoin') {
      const g = getGame()
      if (!g?.code) return true
      try {
        const info = await fetchJSON('/api/host/rejoin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: g.code, seat: Number(v) }),
        })
        const origin = state.host?.bestPublicOrigin || location.origin
        const url = `${origin}/#rejoin=${info.code}:${info.rejoinCode}`
        state.rejoinLink = { ...info, url }
        try { await navigator.clipboard.writeText(url); warn('Link de reconexão copiado!') } catch {}
      } catch (e) { warn(e.message) }
      onRefresh?.()
      return true
    }
    if (act === 'reopen') {
      try {
        const info = await fetchJSON('/api/host/reopen', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: v }),
        })
        onRejoin?.(info.code, info.rejoinCode)
      } catch (e) { warn(e.message) }
      return true
    }
    if (act === 'exportSessions') {
      const blob = new Blob([localStorage.getItem('rooms') || '{}'], { type: 'application/json' })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = 'arkham-salas-navegador.json'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 1500)
      return true
    }
    if (act === 'importSessions') {
      document.getElementById('sessionImportInput')?.click()
      return true
    }
    return false
  }

  async function handleChange(ev) {
    const t = ev.target
    if (t.id === 'artOverwrite') { state.overwrite = t.checked; return true }
    if (t.id === 'artMissingOnly') { state.missingOnly = t.checked; await refreshManifest(); onRefresh?.(); return true }
    if (t.id === 'artZipInput') { await uploadZipFile(t.files?.[0]); t.value = ''; return true }
    if (t.id === 'artFolderInput') { await uploadBatchFiles(t.files); t.value = ''; return true }
    if (t.id === 'artFilesInput') { await uploadBatchFiles(t.files); t.value = ''; return true }
    if (t.id === 'artReplaceInput') {
      const tgt = replaceTarget; replaceTarget = null
      if (tgt && t.files?.[0]) await uploadBatchFiles([t.files[0]], tgt)
      t.value = ''
      return true
    }
    if (t.id === 'sessionImportInput' && t.files?.[0]) {
      try {
        const parsed = JSON.parse(await t.files[0].text())
        const cur = JSON.parse(localStorage.getItem('rooms') || '{}')
        localStorage.setItem('rooms', JSON.stringify({ ...cur, ...parsed }))
        warn('Acessos importados!')
        onRefresh?.()
      } catch { warn('Arquivo JSON inválido.') }
      t.value = ''
      return true
    }
    return false
  }

  let searchTimer = null
  function handleInput(ev) {
    if (ev.target.id === 'artQuery') {
      state.query = ev.target.value
      clearTimeout(searchTimer)
      searchTimer = setTimeout(async () => { await refreshManifest(); onRefresh?.() }, 180)
      return true
    }
    return false
  }

  function bindDropzone() {
    const dz = document.getElementById('artDropzone')
    if (!dz || dz.dataset.bound) return
    dz.dataset.bound = '1'
    dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('over') })
    dz.addEventListener('dragleave', () => dz.classList.remove('over'))
    dz.addEventListener('drop', async e => {
      e.preventDefault()
      dz.classList.remove('over')
      const files = []
      const items = [...(e.dataTransfer?.items || [])]
      const readEntry = entry => new Promise(res => {
        if (!entry) return res()
        if (entry.isFile) {
          entry.file(f => {
            try { Object.defineProperty(f, 'webkitRelativePath', { value: entry.fullPath.replace(/^\//, '') }) } catch {}
            files.push(f); res()
          }, () => res())
        } else if (entry.isDirectory) {
          const reader = entry.createReader()
          const batch = () => reader.readEntries(async list => {
            if (!list.length) return res()
            for (const sub of list) await readEntry(sub)
            batch()
          }, () => res())
          batch()
        } else res()
      })
      if (items.some(it => it.webkitGetAsEntry)) {
        for (const it of items) await readEntry(it.webkitGetAsEntry())
      } else {
        files.push(...(e.dataTransfer?.files || []))
      }
      if (files.length) uploadBatchFiles(files)
    })
  }

  return {
    state,
    refreshStatus,
    refreshManifest,
    refreshRooms,
    refreshHost,
    bestInviteUrl,
    renderHomeHub,
    renderAssetsPanel,
    renderFriendsPanel,
    renderOnboardingPanel,
    renderResumeExtras,
    handleClick,
    handleChange,
    handleInput,
    bindDropzone,
    isHostClient: () => Boolean(state.status.isHostClient),
    onPanelOpen: async panel => {
      if (panel === 'assets') { await refreshManifest(); onRefresh?.() }
      if (panel === 'friends') {
        const g = getGame()
        if (g?.code && (g.table || g.status === 'lobby') && isHostSeat?.()) state.friendsTab = state.friendsTab || 'internet'
        await refreshHost()
        onRefresh?.()
      }
      if (panel === 'resume') { await refreshRooms(); onRefresh?.() }
    },
  }
}
