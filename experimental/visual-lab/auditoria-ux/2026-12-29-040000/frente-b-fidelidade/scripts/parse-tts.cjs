'use strict';
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', 'report', 'tts-structure.json');
const REFS = [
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

function summarizeObject(o) {
  const tr = o.Transform || {};
  return {
    guid: o.GUID,
    name: o.Name,
    nickname: o.Nickname || '',
    description: (o.Description || '').slice(0, 140),
    tags: o.Tags || [],
    pos: {
      x: +(tr.posX || 0).toFixed(2),
      y: +(tr.posY || 0).toFixed(2),
      z: +(tr.posZ || 0).toFixed(2),
    },
    rotY: +(tr.rotY || 0).toFixed(1),
    scale: {
      x: +(tr.scaleX || 0).toFixed(2),
      y: +(tr.scaleY || 0).toFixed(2),
      z: +(tr.scaleZ || 0).toFixed(2),
    },
    containedCount: Array.isArray(o.ContainedObjects) ? o.ContainedObjects.length : 0,
    hasCustomDeck: !!o.CustomDeck,
    customImage: o.CustomImage ? (o.CustomImage.ImageURL || '').slice(0, 120) : null,
    mesh: o.CustomMesh ? (o.CustomMesh.MeshURL || '').slice(0, 120) : null,
    locked: !!o.Locked,
  };
}

function analyzeSave(ref) {
  const stat = fs.statSync(ref.path);
  const raw = JSON.parse(fs.readFileSync(ref.path, 'utf8'));
  const objs = raw.ObjectStates || [];
  const byName = {};
  for (const o of objs) {
    byName[o.Name] = (byName[o.Name] || 0) + 1;
  }

  const keyKeywords = /azathoth|codex|códice|códi|cenár|scenar|mit[o]|mythos|evento|event|encontr|encounter|vitrine|display|ativo|asset|monstr|monster|manchete|headline|condi[çc]|condition|feiti[çc]|spell|aliad|all[iy]|instáv|unstable|anomali|anomal|pista|clue|perdi|doom|desc|discard|northside|downtown|easttown|merchant|rivertown|uptown|southside|miskatonic|french|bairro|rua|street|investig|agnes|tommy|stella|mark|diana|rex|ficha|sheet|deck|pilha|bag|saco|bolsa|dados|dice|rest|remanescente|remnant|foco|focus|dinheir|money|vida|health|sanidad|sanity/i;

  const summarized = objs.map(summarizeObject);
  const keyObjects = summarized.filter((o) =>
    keyKeywords.test(`${o.nickname} ${o.description} ${(o.tags || []).join(' ')}`)
  );

  // Also grab all larger Custom_Tile / Custom_Board / Custom_PDF / Custom_Model / Custom_Token / Deck / Card / Bag
  const tilesAndBoards = summarized.filter(
    (o) =>
      o.name === 'Custom_Tile' ||
      o.name === 'Custom_Board' ||
      o.name === 'Custom_Token' ||
      o.name === 'Custom_PDF' ||
      (o.name === 'Custom_Model' && (o.scale.x >= 2 || o.scale.z >= 2))
  );

  const decksAndBags = summarized.filter(
    (o) => o.name === 'Deck' || o.name === 'DeckCustom' || o.name === 'Bag' || o.name === 'Custom_Model_Bag' || o.name === 'Infinite_Bag' || o.name === 'Custom_Model_Infinite_Bag'
  );

  const figSizes = summarized
    .filter((o) => o.name === 'Figurine_Custom' || o.name === 'Custom_Model' || o.name === 'Custom_Assetbundle')
    .filter((o) => o.scale.x < 3 && o.scale.z < 3)
    .slice(0, 60);

  // Bounding box of tiles/boards
  const bbox = (arr) => {
    if (!arr.length) return null;
    const xs = arr.map((a) => a.pos.x);
    const zs = arr.map((a) => a.pos.z);
    return {
      minX: Math.min(...xs),
      maxX: Math.max(...xs),
      minZ: Math.min(...zs),
      maxZ: Math.max(...zs),
      count: arr.length,
    };
  };

  // Sample deck nicknames
  const deckList = decksAndBags
    .filter((o) => o.nickname || o.containedCount > 0)
    .map((o) => ({
      name: o.name,
      nickname: o.nickname,
      pos: o.pos,
      rotY: o.rotY,
      scale: o.scale,
      containedCount: o.containedCount,
      tags: o.tags,
    }));

  // Inspect Azathoth scenario references inside ContainedObjects too
  const scenarioMentions = [];
  function walk(list, parentNick) {
    if (!Array.isArray(list)) return;
    for (const o of list) {
      const nick = o.Nickname || '';
      if (/azathoth|approach|aproxima|instáv|unstable|espac|anomali|codex|códice|vitrine|display/i.test(nick)) {
        scenarioMentions.push({
          parent: parentNick || '(root)',
          name: o.Name,
          nickname: nick,
          pos: o.Transform ? { x: +(o.Transform.posX || 0).toFixed(2), z: +(o.Transform.posZ || 0).toFixed(2) } : null,
          scale: o.Transform ? { x: +(o.Transform.scaleX || 0).toFixed(2), z: +(o.Transform.scaleZ || 0).toFixed(2) } : null,
          tags: o.Tags || [],
        });
      }
      if (Array.isArray(o.ContainedObjects) && o.ContainedObjects.length) {
        walk(o.ContainedObjects, nick || parentNick);
      }
    }
  }
  walk(objs, '');

  return {
    id: ref.id,
    path: ref.path,
    bytes: stat.size,
    saveName: raw.SaveName || '',
    gameMode: raw.GameMode || '',
    date: raw.Date || '',
    versionNumber: raw.VersionNumber || '',
    totalRootObjects: objs.length,
    countByType: byName,
    tilesAndBoardsBBox: bbox(tilesAndBoards),
    tilesAndBoards: tilesAndBoards.slice(0, 120),
    decksAndBagsCount: deckList.length,
    decksAndBags: deckList.slice(0, 120),
    keyObjectsCount: keyObjects.length,
    keyObjects: keyObjects.slice(0, 160),
    figSample: figSizes.slice(0, 30),
    scenarioMentionsCount: scenarioMentions.length,
    scenarioMentions: scenarioMentions.slice(0, 100),
    hasLuaScript: !!(raw.LuaScript && raw.LuaScript.length > 0),
    luaScriptLength: raw.LuaScript ? raw.LuaScript.length : 0,
  };
}

const results = {};
for (const ref of REFS) {
  console.log(`Parsing ${ref.id}...`);
  results[ref.id] = analyzeSave(ref);
  console.log(
    `  -> root=${results[ref.id].totalRootObjects}, tiles=${results[ref.id].tilesAndBoards.length}, decks=${results[ref.id].decksAndBagsCount}, keys=${results[ref.id].keyObjectsCount}, luaLen=${results[ref.id].luaScriptLength}`
  );
}

fs.writeFileSync(OUT, JSON.stringify(results, null, 2), 'utf8');
console.log(`Wrote ${OUT}`);
