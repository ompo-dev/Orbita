import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { places, geoCenter, mercator, span } from '../src/domains/geo.ts';
mkdirSync('.cache', { recursive: true });
export function fetchOnce(url, path) {
  if (!existsSync(path)) {
    const bytes = execFileSync(
      'curl',
      [
        '--fail',
        '--max-time',
        '45',
        '--retry',
        '3',
        '-sSL',
        '-A',
        'OrbitaDemo/1.0 (github.com/ompo-dev/Orbita)',
        url,
      ],
      { maxBuffer: 8 * 1024 * 1024 },
    );
    if (!bytes.length) throw Error(path);
    writeFileSync(path, bytes);
  }
  return readFileSync(path);
}
export const areas = [
  { key: 'metro', ...geoCenter, z: 12, span, pixels: 3072 },
  ...['casa', 'cafe', 'parque', 'studio'].map((key) => ({
    key,
    ...places[key],
    z: 14,
    span: 3.2,
    pixels: 1536,
  })),
];
const template = JSON.parse(fetchOnce('https://tiles.openfreemap.org/planet', '.cache/source.json'))
  .tiles[0];
for (const a of areas) {
  const p = mercator(a.lon, a.lat, a.z);
  a.left = p.x - a.span / 2;
  a.top = p.y - a.span / 2;
  a.tiles = [];
  for (let x = Math.floor(a.left); x < a.left + a.span; x++)
    for (let y = Math.floor(a.top); y < a.top + a.span; y++) {
      const path = '.cache/' + [a.z, x, y].join('-') + '.pbf';
      fetchOnce(template.replace('{x}', x).replace('{y}', y).replace('{z}', a.z), path);
      a.tiles.push({ x, y, path });
    }
  console.log(a.key, a.tiles.length);
}
const routes = {};
for (const [from, to] of [
  ['casa', 'cafe'],
  ['casa', 'parque'],
  ['cafe', 'parque'],
  ['casa', 'studio'],
  ['parque', 'studio'],
  ['studio', 'cafe'],
]) {
  const key = from + '-' + to;
  const points = [from, to].map((id) => places[id].lon + ',' + places[id].lat).join(';');
  const dest = '.cache/full-' + key + '.json';
  if (!existsSync(dest)) await new Promise((resolve) => setTimeout(resolve, 1200));
  const result = JSON.parse(
    fetchOnce(
      'https://router.project-osrm.org/route/v1/driving/' +
        points +
        '?geometries=geojson&overview=full',
      dest,
    ),
  );
  const r = result.routes[0];
  if(r.geometry.coordinates.length<50) throw new Error('Rota incompleta '+key);
  routes[key] = {
    km: Math.round(r.distance / 100) / 10,
    minutes: Math.round(r.duration / 60),
    points: r.geometry.coordinates,
  };
}
writeFileSync('src/data/routes.json', JSON.stringify(routes));
