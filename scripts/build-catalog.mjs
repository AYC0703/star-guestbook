// 预处理 d3-celestial 数据 -> 精简目录 JSON
// 用法: CATALOG_SRC=/path/to/d3-celestial/data node scripts/build-catalog.mjs
// 输出: public/catalog/{stars,lines,bounds,names}.json
import fs from 'node:fs';
import path from 'node:path';

const srcDir = process.env.CATALOG_SRC || path.resolve('../.catalog-src');
const outDir = path.resolve('public/catalog');
fs.mkdirSync(outDir, { recursive: true });

const r2 = (n) => Math.round(n * 100) / 100;

function readJSON(name) {
  return JSON.parse(fs.readFileSync(path.join(srcDir, name), 'utf8'));
}

function num(v, fallback) {
  const n = parseFloat(String(v));
  return Number.isFinite(n) ? n : fallback;
}

// ---- 恒星: [ra, dec, mag, bv]，按星等升序（亮 -> 暗） ----
const starsGeo = readJSON('stars.6.json');
const stars = starsGeo.features
  .map((f) => {
    const [ra, dec] = f.geometry.coordinates;
    return [r2(ra), r2(dec), r2(num(f.properties.mag, 6)), r2(num(f.properties.bv, 0))];
  })
  .sort((a, b) => a[2] - b[2]);
fs.writeFileSync(path.join(outDir, 'stars.json'), JSON.stringify(stars));

// ---- 星座连线: 折线数组 ----
const linesGeo = readJSON('constellations.lines.json');
const lines = [];
for (const f of linesGeo.features) {
  for (const ls of f.geometry.coordinates) {
    lines.push(ls.map(([ra, dec]) => [r2(ra), r2(dec)]));
  }
}
fs.writeFileSync(path.join(outDir, 'lines.json'), JSON.stringify(lines));

// ---- 星座边界: 环数组 ----
const boundsGeo = readJSON('constellations.bounds.json');
const bounds = [];
for (const f of boundsGeo.features) {
  for (const ring of f.geometry.coordinates) {
    bounds.push(ring.map(([ra, dec]) => [r2(ra), r2(dec)]));
  }
}
fs.writeFileSync(path.join(outDir, 'bounds.json'), JSON.stringify(bounds));

// ---- 星座命名: [ra, dec, label] ----
const namesGeo = readJSON('constellations.json');
const names = [];
for (const f of namesGeo.features) {
  const [ra, dec] = f.geometry.coordinates;
  const p = f.properties;
  names.push([r2(ra), r2(dec), p.zh || p.name || p.desig || f.id]);
}
fs.writeFileSync(path.join(outDir, 'names.json'), JSON.stringify(names));

console.log('stars:', stars.length);
console.log('lines polylines:', lines.length);
console.log('bounds rings:', bounds.length);
console.log('names:', names.length);
