import routes from './routes.json';
import { project, type PlaceKey } from '../domains/geo.ts';
import { Person, tripFor } from '../domains/model.ts';
export function route(from: PlaceKey, to: PlaceKey) {
  const direct = routes[(from + '-' + to) as keyof typeof routes];
  const data = direct ?? routes[(to + '-' + from) as keyof typeof routes];
  if (!data) return null;
  const points = data.points.map(([lon, lat]) => project(lon, lat));
  return { ...data, points: direct ? points : points.reverse() };
}
export function trip(p: Person, day = 0) {
  const r = tripFor(p, day);
  return { ...r, ...route(r.start, r.end)! };
}
export function summary(ps: Person[]) {
  const trips = ps.flatMap((p) => Array.from({ length: 7 }, (_, day) => trip(p, day)));
  return {
    distance: Math.round(trips.reduce((a, t) => a + t.km, 0)),
    minutes: trips.reduce((a, t) => a + t.minutes, 0),
    count: trips.length,
    top: Math.max(...trips.map((t) => t.top)),
    speed: trips.reduce((a, t) => a + t.speed, 0),
    phone: trips.reduce((a, t) => a + t.phone, 0),
    brake: trips.reduce((a, t) => a + t.brake, 0),
    accel: trips.reduce((a, t) => a + t.accel, 0),
  };
}
