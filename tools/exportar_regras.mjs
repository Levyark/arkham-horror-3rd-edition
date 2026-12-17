// Extrai apenas programas de regras. Nunca abre uma sala ou o banco de partidas.
import { readFileSync, writeFileSync } from 'node:fs'
import { section } from '../server/sections.js'

const dir = new URL('../private/', import.meta.url)
const read = name => JSON.parse(readFileSync(new URL(name + '.json', dir), 'utf8'))
const game = read('game')
const catalog = read('catalog')
const programs = []
for (const key of [...game.decks.eventos, ...Object.keys(catalog.locs).flatMap(n => game.decks[n])]) {
  const card = game.cards[key]
  for (const spot of catalog.locs[card.nb || card.deck]) {
    const ops = section(card.tts, spot)
    if (ops) programs.push({tts:card.tts, spot, ops})
  }
}
writeFileSync(new URL('biblioteca/programas.json', dir), JSON.stringify(programs))
console.log(programs.length, 'trechos com operações do motor')
