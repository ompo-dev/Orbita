export type Point = { x: number; y: number };
export const places = {
  casa: { title: 'Casa', area: 'Petrópolis, Porto Alegre', lat: -30.0348, lon: -51.1777 },
  cafe: { title: 'Café Aurora', area: 'Centro, Gravataí', lat: -29.942, lon: -50.995 },
  parque: { title: 'Parque', area: 'Viamão', lat: -30.075, lon: -51.091 },
  studio: { title: 'Estúdio', area: 'Centro, Canoas', lat: -29.919, lon: -51.183 },
  orla: { title: 'Orla do Guaíba', area: 'Porto Alegre', lat: -30.0422, lon: -51.2383 },
  faculdade: { title: 'Faculdade', area: 'Porto Alegre', lat: -30.061, lon: -51.174 },
  clube: { title: 'Clube', area: 'Cachoeirinha', lat: -29.948, lon: -51.094 },
};
export type PlaceKey = keyof typeof places;
export const geoCenter = { lon: -51.112, lat: -30.005 };
export function mercator(lon: number, lat: number, z = 12) {
  const scale = 2 ** z;
  return {
    x: ((lon + 180) / 360) * scale,
    y: ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * scale,
  };
}
export const span = 6.4;
const origin = mercator(geoCenter.lon, geoCenter.lat);
export function project(lon: number, lat: number): Point {
  const p = mercator(lon, lat);
  return { x: (p.x - origin.x) / span, y: (p.y - origin.y) / span };
}
export function locate(id: PlaceKey) {
  const p = places[id];
  return project(p.lon, p.lat);
}
export function along(path: Point[], progress: number) {
  const distances = path.map((p, i) => (i ? Math.hypot(p.x - path[i - 1].x, p.y - path[i - 1].y) : 0));
  let remaining = distances.reduce((a, b) => a + b, 0) * Math.max(0, Math.min(1, progress));
  for (let i = 1; i < path.length; i++) {
    const len = distances[i];
    if (remaining <= len && len > 0) {
      const t = remaining / len;
      const a = path[i - 1],
        b = path[i];
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        heading: (Math.atan2(b.x - a.x, a.y - b.y) * 180) / Math.PI,
      };
    }
    remaining -= len;
  }
  return { ...path[path.length - 1], heading: 0 };
}
