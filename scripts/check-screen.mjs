import { createCanvas, loadImage } from '@napi-rs/canvas';
import assert from 'node:assert/strict';

// Sample the map and lower panel independently, excluding the status and home bars.
// A running process can still be displaying an empty native view or the splash.
const shot = await loadImage(process.argv[2]);
const context = createCanvas(180, 360).getContext('2d');
context.drawImage(shot, 0, 0, 180, 360);
for (const [section, y, height] of [['map', 50, 135], ['panel', 250, 85]]) {
  const samples = context.getImageData(0, y, 180, height).data;
  const colors = new Set();
  let min = 255, max = 0, edges = 0;
  for (let j = 0; j < samples.length; j += 4) {
    const r = samples[j], g = samples[j+1], b = samples[j+2];
    colors.add((r >> 4) * 256 + (g >> 4) * 16 + (b >> 4));
    const v = (r + g + b)/3;
    min = Math.min(min, v);
    max = Math.max(max, v);
    if (j && Math.abs(samples[j-4] - r)>25) edges++;
  }
  console.log(section, {colors: colors.size, min, max, edges});
  assert.ok(colors.size >= 20 && max - min > 50 && edges > 60, section + ' has no visible content');
}
