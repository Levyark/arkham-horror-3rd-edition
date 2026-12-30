'use strict';
const fs = require('fs');
const path = require('path');

const savePath = 'C:\\Users\\levya\\Documents\\Arkham\\Release\\Release 1.3 Experimental (Versão 5).json';
const raw = JSON.parse(fs.readFileSync(savePath, 'utf8'));
const objs = raw.ObjectStates || [];

const fmt = (o) => {
  const t = o.Transform || {};
  return {
    guid: o.GUID,
    name: o.Name,
    nick: (o.Nickname || '').replace(/\r?\n/g, ' ').slice(0, 80),
    desc: (o.Description || '').replace(/\r?\n/g, ' ').slice(0, 90),
    x: +(t.posX || 0).toFixed(2),
    y: +(t.posY || 0).toFixed(2),
    z: +(t.posZ || 0).toFixed(2),
    rotY: +(t.rotY || 0).toFixed(1),
    sx: +(t.scaleX || 0).toFixed(2),
    sy: +(t.scaleY || 0).toFixed(2),
    sz: +(t.scaleZ || 0).toFixed(2),
    cnt: Array.isArray(o.ContainedObjects) ? o.ContainedObjects.length : 0,
    tags: (o.Tags || []).join(','),
  };
};

// 1. Named objects in the central board area (x in [-45, 50], z in [-35, 35])
const all = objs.map(fmt);
console.log('=== TOTAL ROOT OBJECTS:', all.length);
console.log('=== TABLE / MAT / BOARD BACKDROPS ===');
for (const o of all.filter(a => a.sx >= 4 || a.sz >= 4 || /board|mat|table|mesa|mapa/i.test(a.nick + ' ' + a.name))) {
  console.log(`  [${o.name}] "${o.nick}" pos=(${o.x}, ${o.y}, ${o.z}) scale=(${o.sx}, ${o.sy}, ${o.sz}) tags=[${o.tags}]`);
}

console.log('\n=== TILES & STREETS (Custom_Tile / neighborhood / street) ===');
const tiles = all.filter(a => a.name === 'Custom_Tile' || /bairro|distrito|rua|street|northside|downtown|easttown|merchant|rivertown|uptown|southside|miskatonic|french|zona |campus|estação|hospital|velha|orla/i.test(a.nick));
for (const o of tiles.sort((a, b) => b.z - a.z || a.x - b.x)) {
  console.log(`  [${o.name}] "${o.nick}" pos=(${o.x}, ${o.y}, ${o.z}) rotY=${o.rotY} scale=(${o.sx}, ${o.sz}) tags=[${o.tags}]`);
}

console.log('\n=== DECKS & BAGS (with nickname or >= 2 cards) ===');
for (const o of all.filter(a => /Deck|Bag/i.test(a.name) && (a.nick || a.cnt >= 2)).sort((a, b) => b.z - a.z || a.x - b.x)) {
  console.log(`  [${o.name} x${o.cnt}] "${o.nick}" pos=(${o.x}, ${o.y}, ${o.z}) rotY=${o.rotY} scale=(${o.sx}, ${o.sz}) tags=[${o.tags}]`);
}

console.log('\n=== SCENARIO / CODEX / MYTHOS / UNSTABLE / ANOMALY / EVENT / DISPLAY OBJECTS ===');
const scRe = /azathoth|codex|códice|cenár|mito|mythos|instáv|unstable|anomali|descart|discard|vitrine|display|manchete|headline|portal|fenda|perdi|doom|pista|clue|remanescente|remnant|foco|focus|arquivo|archive|relógio|turno|fase|phase|round|rodada|primeiro|first/i;
for (const o of all.filter(a => scRe.test(a.nick + ' ' + a.desc + ' ' + a.tags)).sort((a, b) => b.z - a.z || a.x - b.x)) {
  console.log(`  [${o.name} x${o.cnt}] "${o.nick}" pos=(${o.x}, ${o.y}, ${o.z}) scale=(${o.sx}, ${o.sz}) desc="${o.desc}"`);
}

console.log('\n=== FIGURINES (Custom_Assetbundle / Figurine) ===');
for (const o of all.filter(a => /Assetbundle|Figurine/i.test(a.name)).slice(0, 40)) {
  console.log(`  [${o.name}] "${o.nick}" pos=(${o.x}, ${o.y}, ${o.z}) scale=(${o.sx}, ${o.sy}, ${o.sz}) tags=[${o.tags}]`);
}

// 2. Check LuaScript snippets for Azathoth setup coordinates or unstable space
const lua = raw.LuaScript || '';
console.log('\n=== LUA SCRIPT CHECK FOR AZATHOTH / UNSTABLE / CODEX / DISPLAY ===');
for (const pat of [/approach|Azathoth se Aproxima/i, /unstable|inst[aá]vel/i, /vitrine|display/i, /codex|c[oó]dice/i]) {
  const idx = lua.search(pat);
  console.log(`  pattern ${pat}: ${idx >= 0 ? 'FOUND at ' + idx : 'not found'}`);
}
