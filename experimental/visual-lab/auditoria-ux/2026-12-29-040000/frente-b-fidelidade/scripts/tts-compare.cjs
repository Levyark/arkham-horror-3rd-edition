'use strict';
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', 'report', 'tts-board-compare.json');
const refs = [
  {
    id: 'release-1.3-v5',
    path: 'C:\\Users\\levya\\Documents\\Arkham\\Release\\Release 1.3 Experimental (Versão 5).json',
  },
  {
    id: 'icones-corrigidos',
    path: 'C:\\Users\\levya\\Documents\\My Games\\Tabletop Simulator\\Saves\\AH BR com IA\\ícones corrigidos.json',
  },
  {
    id: 'beta-60-v1',
    path: 'C:\\Users\\levya\\Documents\\My Games\\Tabletop Simulator\\Saves\\AH BR com IA\\Beta\\Versão Beta 60 - Versão 1.0.json',
  },
];

// Summarize root objects in the play mat region for each save
const summary = {};
for (const r of refs) {
  const raw = JSON.parse(fs.readFileSync(r.path, 'utf8'));
  const objs = raw.ObjectStates || [];
  const nearBoard = objs
    .filter((o) => {
      const t = o.Transform || {};
      return Math.abs(t.posX || 0) <= 55 && Math.abs(t.posZ || 0) <= 35;
    })
    .map((o) => ({
      name: o.Name,
      nick: (o.Nickname || '').replace(/\r?\n/g, ' '),
      tags: o.Tags || [],
      pos: [+(o.Transform.posX || 0).toFixed(2), +(o.Transform.posY || 0).toFixed(2), +(o.Transform.posZ || 0).toFixed(2)],
      scale: [+(o.Transform.scaleX || 0).toFixed(2), +(o.Transform.scaleY || 0).toFixed(2), +(o.Transform.scaleZ || 0).toFixed(2)],
      cnt: Array.isArray(o.ContainedObjects) ? o.ContainedObjects.length : 0,
    }));

  // Find display/vitrine area (left side x < -40)
  const leftArea = objs
    .filter((o) => (o.Transform?.posX || 0) < -40 && Math.abs(o.Transform?.posZ || 0) <= 35)
    .map((o) => ({ name: o.Name, nick: o.Nickname || '', x: +o.Transform.posX.toFixed(1), z: +o.Transform.posZ.toFixed(1), cnt: (o.ContainedObjects || []).length }));

  // Check active tiles / bags / decks with tags or nicknames
  const namedDecks = objs
    .filter((o) => /Deck|Bag/i.test(o.Name) && o.Nickname)
    .map((o) => ({
      name: o.Name,
      nick: o.Nickname,
      cnt: (o.ContainedObjects || []).length,
      pos: [+(o.Transform.posX || 0).toFixed(1), +(o.Transform.posZ || 0).toFixed(1)],
      scale: [+(o.Transform.scaleX || 0).toFixed(2), +(o.Transform.scaleZ || 0).toFixed(2)],
    }))
    .sort((a, b) => b.pos[1] - a.pos[1] || a.pos[0] - b.pos[0]);

  // Check if any scenario cards inside decks mention Azathoth
  const azathothHits = [];
  function walk(list, parent) {
    for (const o of list || []) {
      const nick = o.Nickname || '';
      const desc = o.Description || '';
      if (/azathoth|caos cego|chegada de azathoth|aproxima/i.test(nick + ' ' + desc)) {
        azathothHits.push({ parent, name: o.Name, nick, desc: desc.slice(0, 120) });
      }
      if (o.ContainedObjects) walk(o.ContainedObjects, nick || parent);
    }
  }
  walk(objs, '(root)');

  // Measure typical neighborhood tile size & investigator figurine scale
  const nbTiles = objs.filter((o) => (o.Tags || []).includes('neighborhood') && o.Name === 'Custom_Tile');
  const invFigs = objs.filter((o) => /Assetbundle/i.test(o.Name) && o.Nickname && !/mesa|extens/i.test(o.Nickname));
  const scriptTokens = objs.filter((o) => /Custom_Token|Custom_Model/i.test(o.Name) && /pista|perdi|anomali|vida|sanidade|dinheiro|foco|remanescente|espólio/i.test(o.Nickname || ''));

  // Measure player zones (scripting triggers or Custom_Board around z ~ -21.5)
  const playerBoards = objs.filter((o) => o.Name === 'Custom_Board' && (o.Transform?.posZ || 0) < -15);
  const topZoneItems = objs.filter((o) => (o.Transform?.posZ || 0) > 17 && (o.Transform?.posZ || 0) < 34 && Math.abs(o.Transform?.posX || 0) <= 50 && !/ScriptingTrigger/i.test(o.Name));

  summary[r.id] = {
    totalRoot: objs.length,
    nearBoardCount: nearBoard.length,
    leftAreaCount: leftArea.length,
    leftAreaSample: leftArea.slice(0, 20),
    namedDecks,
    azathothHits: azathothHits.slice(0, 25),
    nbTileCount: nbTiles.length,
    nbTileSampleScale: nbTiles[0] ? { sx: nbTiles[0].Transform.scaleX, sy: nbTiles[0].Transform.scaleY, sz: nbTiles[0].Transform.scaleZ } : null,
    invFigCount: invFigs.length,
    invFigs: invFigs.map((f) => ({ nick: f.Nickname, scale: [+f.Transform.scaleX.toFixed(2), +f.Transform.scaleY.toFixed(2), +f.Transform.scaleZ.toFixed(2)], pos: [+f.Transform.posX.toFixed(1), +f.Transform.posZ.toFixed(1)] })).slice(0, 20),
    tokenItems: scriptTokens.map((t) => ({ name: t.Name, nick: t.Nickname, scale: [+t.Transform.scaleX.toFixed(2), +t.Transform.scaleZ.toFixed(2)], pos: [+t.Transform.posX.toFixed(1), +t.Transform.posZ.toFixed(1)] })).slice(0, 30),
    playerBoardsCount: playerBoards.length,
    playerBoards: playerBoards.map((p) => ({ nick: p.Nickname || '(unnamed)', pos: [+p.Transform.posX.toFixed(2), +p.Transform.posZ.toFixed(2)], scale: [+p.Transform.scaleX.toFixed(2), +p.Transform.scaleZ.toFixed(2)] })),
    topZoneItems: topZoneItems.map((i) => ({ name: i.Name, nick: i.Nickname || '(unnamed)', pos: [+i.Transform.posX.toFixed(2), +i.Transform.posZ.toFixed(2)], scale: [+i.Transform.scaleX.toFixed(2), +i.Transform.scaleZ.toFixed(2)], cnt: (i.ContainedObjects || []).length })),
  };
}

// Also check local art folders counts
const artDirs = ['cartas_individuais', 'cartas_investigadores', 'cartas_monstros', 'cartas_vizinhancas', 'Correcoes_imagens'];
const artCounts = {};
for (const d of artDirs) {
  const full = path.join('C:\\Users\\levya\\Documents\\Arkham', d);
  if (fs.existsSync(full)) {
    const entries = fs.readdirSync(full, { withFileTypes: true });
    artCounts[d] = { totalEntries: entries.length, dirs: entries.filter((e) => e.isDirectory()).map((e) => e.name).slice(0, 25), filesSample: entries.filter((e) => e.isFile()).map((e) => e.name).slice(0, 10) };
  }
}

fs.writeFileSync(OUT, JSON.stringify({ saves: summary, localArtDirs: artCounts }, null, 2), 'utf8');
console.log('Wrote', OUT);
for (const [id, s] of Object.entries(summary)) {
  console.log(`\n=== ${id} ===`);
  console.log(`  root=${s.totalRoot}, nearBoard=${s.nearBoardCount}, leftArea=${s.leftAreaCount}, nbTiles=${s.nbTileCount}, invFigs=${s.invFigCount}, playerBoards=${s.playerBoardsCount}`);
  console.log(`  topZoneItems (${s.topZoneItems.length}):`);
  for (const t of s.topZoneItems.slice(0, 25)) console.log(`    [${t.name} x${t.cnt}] "${t.nick}" pos=(${t.pos}) scale=(${t.scale})`);
  console.log(`  namedDecks (${s.namedDecks.length}):`);
  for (const d of s.namedDecks.slice(0, 25)) console.log(`    [${d.name} x${d.cnt}] "${d.nick}" pos=(${d.pos})`);
  console.log(`  azathothHits (${s.azathothHits.length}):`, s.azathothHits.slice(0, 5));
}
