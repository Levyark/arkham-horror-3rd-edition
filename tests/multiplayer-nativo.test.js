import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { store } from '../server/store.js'
import { openSession } from '../server/session.js'
import { createMultiplayerManager, detectLocalAddresses } from '../server/multiplayer.js'

test('store/session: issueRejoin e claimRejoin reconectam amigo em partida em andamento (uso único + TTL + host-only)', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'arkham-rejoin-'))
  const db = store(join(dir, 'rooms.sqlite'), { rejoinTtlMs: 200 })
  try {
    const msgsHost = []
    const host = openSession(db, m => msgsHost.push(m), () => '')
    host.receive({ a: 'create', name: 'Anfitrião', protocol: 1 })
    const roomCode = msgsHost.find(m => m.welcome).welcome.code

    const msgsFriend = []
    const friend = openSession(db, m => msgsFriend.push(m), () => '')
    friend.receive({ a: 'join', code: roomCode, name: 'Amigo', protocol: 1 })
    const friendSeat = msgsFriend.find(m => m.welcome).welcome.seat
    assert.equal(friendSeat, 1)

    // Inicia partida (join comum passa a ser bloqueado)
    host.receive({ a: 'start' })
    const lateMsgs = []
    const late = openSession(db, m => lateMsgs.push(m), () => '')
    late.receive({ a: 'join', code: roomCode, name: 'Invasor', protocol: 1 })
    assert.match(lateMsgs.at(-1).error, /Partida iniciada/)

    // Não-anfitrião não consegue emitir rejoin
    friend.receive({ a: 'issueRejoin', seat: 0 })
    assert.match(msgsFriend.at(-1).error, /Apenas o anfitrião/)

    // Anfitrião gera link de reconexão para o assento 1
    host.receive({ a: 'issueRejoin', seat: 1 })
    const info = msgsHost.at(-1).rejoinIssued
    assert.equal(info.code, roomCode)
    assert.equal(info.seat, 1)
    assert.ok(info.rejoinCode.length >= 8)

    // Amigo em navegador novo (sem token) resgata o link e entra no assento 1
    const rejoinMsgs = []
    const rejoined = openSession(db, m => rejoinMsgs.push(m), () => '')
    rejoined.receive({ a: 'claimRejoin', code: roomCode, rejoinCode: info.rejoinCode, protocol: 1 })
    const welcome2 = rejoinMsgs.find(m => m.welcome)?.welcome
    assert.ok(welcome2)
    assert.equal(welcome2.code, roomCode)
    assert.equal(welcome2.seat, 1)
    assert.ok(welcome2.token)

    // Reutilizar o mesmo código falha (uso único!)
    const reuseMsgs = []
    const reuse = openSession(db, m => reuseMsgs.push(m), () => '')
    reuse.receive({ a: 'claimRejoin', code: roomCode, rejoinCode: info.rejoinCode, protocol: 1 })
    assert.match(reuseMsgs.at(-1).error, /inválido ou expirado/)

    // Código expirado falha
    const expInfo = db.issueRejoin(roomCode, 1)
    await new Promise(r => setTimeout(r, 260))
    assert.throws(() => db.claimRejoin(roomCode, expInfo.rejoinCode), /inválido ou expirado/)

    // listRooms não vaza tokens/hashes
    const rooms = db.listRooms()
    assert.equal(rooms.length, 1)
    assert.equal(rooms[0].code, roomCode)
    assert.equal(rooms[0].keys, undefined)
    assert.equal(rooms[0].players.length, 2)

    // reopenHost gera código para assento 0
    const hostReopen = db.reopenHost(roomCode)
    assert.equal(hostReopen.seat, 0)

    host.close(); friend.close(); rejoined.close()
  } finally {
    db.close()
    rmSync(dir, { recursive: true, force: true })
  }
})

test('server/multiplayer.js detecta rede local, controla túnel mockado e toggle LAN', async () => {
  const addrs = detectLocalAddresses(4173)
  assert.ok(Array.isArray(addrs))
  for (const a of addrs) {
    assert.ok(a.url.startsWith('http://') && a.url.endsWith(':4173'))
    assert.ok(['LAN', 'VPN'].includes(a.kind))
  }

  let killed = false
  let lanState = null
  const mockSpawn = () => {
    const proc = new EventEmitter()
    proc.stdout = new EventEmitter()
    proc.stderr = new EventEmitter()
    proc.kill = () => { killed = true; proc.emit('exit', 0) }
    setTimeout(() => {
      proc.stderr.emit('data', 'https://arkham-mock-room.trycloudflare.com\n')
      proc.stderr.emit('data', 'Registered tunnel connection connIndex=0\n')
    }, 30)
    return proc
  }

  const mp = createMultiplayerManager({
    getPort: () => 4173,
    binDir: tmpdir(),
    onLanToggle: async (enabled) => { lanState = enabled },
    spawnImpl: mockSpawn,
  })

  // Toggle LAN
  const afterLan = await mp.toggleLan(true)
  assert.equal(lanState, true)
  assert.equal(afterLan.lan.enabled, true)
  await mp.toggleLan(false)
  assert.equal(lanState, false)

  // Só testa startTunnel se o binário cloudflared existir neste ambiente
  const st0 = mp.getStatus()
  if (st0.cloudflared.installed) {
    const st1 = await mp.startTunnel()
    assert.equal(st1.tunnel.status, 'online')
    assert.equal(st1.tunnel.url, 'https://arkham-mock-room.trycloudflare.com')
    assert.equal(st1.bestPublicOrigin, 'https://arkham-mock-room.trycloudflare.com')
    const st2 = mp.stopTunnel()
    assert.equal(st2.tunnel.status, 'stopped')
    assert.equal(killed, true)
  }
  mp.shutdown()
})
