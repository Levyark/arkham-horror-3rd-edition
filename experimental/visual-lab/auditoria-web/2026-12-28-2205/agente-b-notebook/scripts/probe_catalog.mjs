import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const root = 'C:/Users/levya/Documents/Arkham Experimental'
const cat = JSON.parse(readFileSync(resolve(root, 'private/catalog.json'), 'utf8'))
const game = JSON.parse(readFileSync(resolve(root, 'private/game.json'), 'utf8'))

const wanted = ['agnes-baker', 'tommy-muldoon', 'stella-clark', 'mark-harrigan', 'diana-stanley', 'rex-murphy']
console.log('=== HEROES CHECK ===')
for (const h of wanted) {
  const p = cat.people[h]
  console.log(h, '->', p ? `${p.name} (id:${p.identity}, hp:${p.health}, san:${p.sanity}, assets:${p.assets.join(', ')})` : 'MISSING')
}

console.log('\n=== ASSETS WITH HEAL / ALLY ===')
for (const [name, a] of Object.entries(cat.assets || {})) {
  const t = (a.text || '')
  if (/recuper|cura|aliado|vida|sanidade|dano|horror/i.test(name + ' ' + t) && /recupere|dano ou horror|cura|Vida|Sanidade/i.test(t)) {
    if (/recupere|cura|dano e.*horror|absorv|aliado/i.test(t)) {
      console.log(`- ${name}: ${t.replace(/\s+/g, ' ').slice(0, 140)}`)
    }
  }
}

console.log('\n=== ITENS/FEITICOS DECK SAMPLE (ally/heal) ===')
for (const deck of ['itens', 'feiticos', 'especiais']) {
  const keys = game.decks[deck] || []
  let shown = 0
  for (const k of keys) {
    const c = game.cards[k]
    if (!c) continue
    if (/Bálsamo|Primeiro|Socorro|Cura|Cura|Enferm|Médic|Soro|Contos|Tâmis|Policial|Cão|Duke|Gato|Beatrice|Dr\.|Médico|Ajudante|Agente|Professor|Guard|Cientista|Repórter|Detetive/i.test(c.name || '')) {
      console.log(`[${deck}] ${k} (${c.tts}): ${c.name}`)
      if (++shown >= 15) break
    }
  }
}

console.log('\n=== MONSTERS SAMPLE ===')
for (const k of (game.decks.monstros || []).slice(0, 10)) {
  const c = game.cards[k]
  console.log(`[monstros] ${k} (${c.tts}): ${c.name}`)
}

console.log('\n=== NEIGHBORHOOD DECKS IN APPROACH ===')
for (const d of Object.keys(game.decks)) {
  if (/^[a-z]/.test(d)) console.log(d, game.decks[d].length)
}

console.log('\n=== SCENARIOS ===')
console.log(Object.keys(cat.scenarios || {}))
