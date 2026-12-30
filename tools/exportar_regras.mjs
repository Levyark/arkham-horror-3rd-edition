// Extrai apenas programas de regras. Nunca abre uma sala ou o banco de partidas.
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { section, bandFor } from '../server/sections.js'
import { headlines } from '../server/headlines.js'
import { debts } from '../server/reckoning.js'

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
for (const key of game.decks.ruas) {
  const {tts} = game.cards[key]
  for (const spot of ['Residencial','Ponte','Arborizada']) {
    const ops = section(tts,spot)
    if (ops) programs.push({tts,spot,ops})
  }
}
for (const key of game.decks.anomalias) {
  const {tts} = game.cards[key]
  const seen = new Set()
  for (let n=0;n<=3;n++) {
    const spot = bandFor(tts,n)
    if (seen.has(spot)) continue
    seen.add(spot)
    const ops = section(tts,null,n)
    if (ops) programs.push({tts,spot,ops})
  }
}
console.log(programs.length, 'trechos com operações do motor')
for (const key of game.decks.manchetes) {
  const {tts} = game.cards[key]
  if (headlines[tts]) programs.push({tts,spot:null,ops:[headlines[tts]]})
}
for (const key of game.decks.pactos) {
  const {tts} = game.cards[key]
  if (debts[tts]) programs.push({tts,spot:null,ops:[{op:'debt',kind:debts[tts]}]})
}
// Um argumento opcional indica outro destino. Ver tools/gerar_base.py.
const out = process.argv[2] ? pathToFileURL(process.argv[2]) : new URL('biblioteca/programas.json', dir)
writeFileSync(out, JSON.stringify(programs))
console.log(Object.keys(headlines).length, 'manchetes comuns com operações')
console.log(Object.keys(debts).length, 'dívidas de Pacto')
