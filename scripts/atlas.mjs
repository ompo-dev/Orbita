// Rasterize a small offline OpenStreetMap extract in two original cartographic styles.
import { createCanvas, Path2D } from '@napi-rs/canvas';
import { readFileSync, writeFileSync } from 'node:fs';
import { VectorTile } from '@mapbox/vector-tile';
import Pbf from 'pbf';
import { areas } from './fetch.mjs';
const themes = {
  day: {
    land: '#bed2be',
    town: '#aab8d4',
    block: '#91a4c5',
    shop: '#b6bbd1',
    green: '#8abc97',
    water: '#5699be',
    coast: '#9fd2dc',
    minor: '#dde2eb',
    artery: '#f9f6ee',
    express: '#fff3c5',
    edge: '#99a5bd',
    rail: '#8792ae',
    trail: '#c6d6d7',
    text: '#485a70',
  },
  night: {
    land: '#172e38',
    town: '#15243e',
    block: '#0c1831',
    shop: '#1a2846',
    green: '#15443f',
    water: '#081b32',
    coast: '#21607b',
    minor: '#304362',
    artery: '#526686',
    express: '#7781a3',
    edge: '#112039',
    rail: '#324364',
    trail: '#213653',
    text: '#adbed7',
  },
};
function draw(a, tile, ctx, t) {
  const { x, y, path } = tile;
  const vt = new VectorTile(new Pbf(readFileSync(path)));
  const unit = a.pixels / a.span;
  const detail = a.z === 14;
  const dx = (x - a.left) * unit,
    dy = (y - a.top) * unit;
  ctx.save();
  ctx.beginPath();
  ctx.rect(
    Math.floor(dx),
    Math.floor(dy),
    Math.ceil(dx + unit) - Math.floor(dx),
    Math.ceil(dy + unit) - Math.floor(dy),
  );
  ctx.clip();
  function layer(key, fn) {
    const l = vt.layers[key];
    if (!l) return;
    for (let i = 0; i < l.length; i++) {
      const f = l.feature(i);
      fn(
        f.properties.class,
        f.properties,
        () => {
          const path = new Path2D();
          for (const line of f.loadGeometry()) {
            for (const [i, p] of line.entries()) {
              const px = dx + (p.x / f.extent) * unit,
                py = dy + (p.y / f.extent) * unit;
              if (!i) path.moveTo(px, py);
              else path.lineTo(px, py);
            }
            if (f.type === 3) path.closePath();
          }
          return path;
        },
        f.type,
      );
    }
  }
  function fill(p, color) {
    ctx.fillStyle = color;
    ctx.fill(p, 'evenodd');
  }
  function line(p, color, w) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.stroke(p);
  }
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  layer('landuse', (kind, p, get, type) => {
    if (type === 3)
      fill(
        get(),
        /park|recreation|cemetery|grass|wood|pitch|playground/.test(kind)
          ? t.green
          : /industrial|commercial|retail|university/.test(kind)
            ? t.shop
            : t.town,
      );
  });
  layer('landcover', (kind, p, get) => {
    if (/wood|forest|grass|park|wetland/.test(kind)) fill(get(), t.green);
  });
  layer('park', (k, p, get, type) => {
    if (type === 3) fill(get(), t.green);
  });
  layer('water', (k, p, get) => {
    const q = get();
    line(q, t.coast, detail ? 6 : 3.5);
    fill(q, t.water);
  });
  layer('waterway', (k, p, get) => {
    line(get(), t.water, k === 'river' ? 3 : 1.3);
  });
  if (detail) layer('building', (k, p, get) => fill(get(), t.block));
  const roads = [[], [], [], [], [], [], []];
  layer('transportation', (kind, p, get, type) => {
    if (type !== 2) return;
    const tier = {
      motorway: 6,
      trunk: 5,
      primary: 4,
      secondary: 3,
      tertiary: 2,
      minor: 1,
      service: 0,
      residential: 1,
      unclassified: 1,
    }[kind];
    if (tier !== undefined && (tier > 0 || detail))
      roads[tier].push([get(), p.ramp || p.brunnel === 'tunnel']);
    else if (kind === 'rail') {
      ctx.setLineDash([4, 4]);
      line(get(), t.rail, 1);
      ctx.setLineDash([]);
    } else if (detail && kind === 'path') line(get(), t.trail, 2.3);
  });
  for (const [i, list] of roads.entries()) {
    const w = (detail ? [3, 6.2, 8, 11, 13, 15, 16] : [0, 1.45, 2.25, 3, 4.4, 5.3, 6])[i];
    if (i > 1) for (const [p, ramp] of list) line(p, t.edge, w * (ramp ? 0.7 : 1) + 1.5);
    for (const [p, ramp] of list)
      line(p, i > 4 ? t.express : i > 1 ? t.artery : t.minor, w * (ramp ? 0.7 : 1));
  }
  if (detail) {
    const used = [];
    layer('transportation_name', (k, props, get, type) => {
      if (type !== 2 || !props.name) return;
      const poly = get()
        .toSVGString()
        .match(/[-]?\d+(?:\.\d+)?/g)
        ?.map(Number);
      if (!poly || poly.length < 4) return;
      const x = poly[0],
        y = poly[1],
        u = poly.at(-2),
        v = poly.at(-1);
      if (Math.hypot(u - x, v - y) < 125) return;
      const px = (x + u) / 2,
        py = (y + v) / 2;
      if (
        px < dx + 70 ||
        py < dy + 70 ||
        px > dx + unit - 70 ||
        py > dy + unit - 70 ||
        used.some(([a, b]) => Math.hypot(a - px, b - py) < 122)
      )
        return;
      used.push([px, py]);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(Math.atan((v - y) / (u - x)));
      ctx.font = 'bold 16px Arial';
      ctx.textAlign = 'center';
      ctx.fillStyle = t.text;
      ctx.fillText(props.name.replace('Avenida ', 'Av. ').replace('Rua ', 'R. '), 0, -6, 185);
      ctx.restore();
    });
  }
  ctx.restore();
}
for (const a of areas)
  for (const [name, t] of Object.entries(themes)) {
    const c = createCanvas(a.pixels, a.pixels),
      ctx = c.getContext('2d');
    ctx.fillStyle = t.land;
    ctx.fillRect(0, 0, a.pixels, a.pixels);
    for (const tile of a.tiles) draw(a, tile, ctx, t);
    const file = 'assets/' + a.key + '-' + name + '.webp';
    writeFileSync(file, c.toBuffer('image/webp', 92));
    console.log(file);
  }
