'use strict';
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '..', 'report', 'tts-art-dims.json');

function jpegSize(buf) {
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) { i++; continue; }
    const marker = buf[i + 1];
    if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
      return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7) };
    }
    const len = buf.readUInt16BE(i + 2);
    i += 2 + len;
  }
  return null;
}
function pngSize(buf) {
  if (buf.length < 24 || buf.readUInt32BE(0) !== 0x89504e47) return null;
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}
function webpSize(buf) {
  if (buf.length < 30 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') return null;
  const chunk = buf.toString('ascii', 12, 16);
  if (chunk === 'VP8X') return { w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3) };
  if (chunk === 'VP8 ') return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
  if (chunk === 'VP8L') {
    const b = buf.readUInt32LE(21);
    return { w: (b & 0x3fff) + 1, h: ((b >> 14) & 0x3fff) + 1 };
  }
  return null;
}
function imgSize(file) {
  const buf = fs.readFileSync(file);
  const ext = path.extname(file).toLowerCase();
  if (ext === '.jpg' || ext === '.jpeg') return jpegSize(buf);
  if (ext === '.png') return pngSize(buf);
  if (ext === '.webp') return webpSize(buf);
  return null;
}

const dirs = {
  cartas_vizinhancas: 'C:\\Users\\levya\\Documents\\Arkham\\cartas_vizinhancas',
  cartas_monstros: 'C:\\Users\\levya\\Documents\\Arkham\\cartas_monstros',
  cartas_investigadores: 'C:\\Users\\levya\\Documents\\Arkham\\cartas_investigadores',
  cartas_individuais: 'C:\\Users\\levya\\Documents\\Arkham\\cartas_individuais',
};

const result = {};
for (const [k, dir] of Object.entries(dirs)) {
  if (!fs.existsSync(dir)) { result[k] = { missing: true }; continue; }
  const files = fs.readdirSync(dir).filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f)).slice(0, 12);
  result[k] = files.map((f) => {
    const fp = path.join(dir, f);
    return { file: f, bytes: fs.statSync(fp).size, dim: imgSize(fp) };
  });
}

// Also compare sample private/art/*.webp dimensions (read-only!)
const webArtDir = 'C:\\Users\\levya\\Documents\\Arkham Experimental\\private\\art';
if (fs.existsSync(webArtDir)) {
  const sampleFiles = fs.readdirSync(webArtDir).filter((f) => /\.webp$/i.test(f));
  const picks = [
    sampleFiles.find((f) => /Alice|Tempestade|Revolver|Revólver|Palavras/i.test(f)),
    sampleFiles.find((f) => /Byakhee|Cultista|Tíndalos/i.test(f)),
    sampleFiles.find((f) => /Azathoth|Cen[aá]rio/i.test(f)),
    sampleFiles.find((f) => /Agnes|Stella|Diana|Mark/i.test(f)),
    sampleFiles.find((f) => /Pista/i.test(f)),
    ...sampleFiles.slice(0, 6),
  ].filter(Boolean);
  result.web_private_art_sample = [...new Set(picks)].map((f) => {
    const fp = path.join(webArtDir, f);
    return { file: f, bytes: fs.statSync(fp).size, dim: imgSize(fp) };
  });
}

fs.writeFileSync(OUT, JSON.stringify(result, null, 2), 'utf8');
console.log('Wrote', OUT);
for (const [k, arr] of Object.entries(result)) {
  console.log(`\n[${k}]`);
  for (const item of arr.slice(0, 6)) console.log(`  ${item.file}: ${item.dim ? item.dim.w + 'x' + item.dim.h : '?'} (${item.bytes} B)`);
}
