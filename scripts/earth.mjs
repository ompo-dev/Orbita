// Rasterize Natural Earth coastlines into land classes for the native sphere mesh.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createCanvas } from '@napi-rs/canvas';
const source = '.cache/ne_land.json';
mkdirSync('.cache', { recursive: true });
if (!existsSync(source))
  execFileSync('curl', [
    '-fSL',
    '--max-time',
    '45',
    '-o',
    source,
    'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_land.geojson',
  ]);
const { features } = JSON.parse(readFileSync(source));
const width = 180,
  height = 90,
  scale = 6;
const canvas = createCanvas(width * scale, height * scale),
  ctx = canvas.getContext('2d');
ctx.fillStyle = 'white';
for (const { geometry: g } of features) {
  for (const poly of g.type === 'Polygon' ? [g.coordinates] : g.coordinates) {
    ctx.beginPath();
    for (const ring of poly) {
      for (let i = 0; i < ring.length; i++) {
        const [lon, lat] = ring[i];
        ctx[i ? 'lineTo' : 'moveTo'](((lon + 180) * scale) / 2, ((90 - lat) * scale) / 2);
      }
      ctx.closePath();
    }
    ctx.fill('evenodd');
  }
}
const rgba = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
const cover = (x, y) => {
  let total = 0;
  for (let i = 0; i < scale; i++)
    for (let j = 0; j < scale; j++) total += rgba[((y * scale + j) * canvas.width + x * scale + i) * 4 + 3];
  return total / (scale * scale * 255);
};
const values = Array.from({ length: width * height }, (_, i) => cover(i % width, Math.floor(i / width)));
const grid = values
  .map((v, i) => {
    const y = 89 - 2 * Math.floor(i / width),
      x = -179 + 2 * (i % width);
    if (v < 0.3) return v > 0.01 ? '1' : '0';
    if (y < -61 || y > 68 || (x > -57 && x < -22 && y > 60)) return '5';
    if (v < 0.71) return '2';
    if ((y > 14 && y < 32 && x > -18 && x < 59) || (x > 118 && x < 147 && y < -18 && y > -31)) return '4';
    return '3';
  })
  .join('');
if (grid.length !== 16200 || !grid.includes('3')) throw Error('Invalid land grid');
writeFileSync('src/data/earth.json', JSON.stringify({ grid }) + '\n');
