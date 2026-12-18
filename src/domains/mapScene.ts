import { active, ago, own, people, titleFor, type Data, type Person, type Track } from './model.ts';
import { places, type PlaceKey } from './geo.ts';
import { route, trip } from '../data/trips.ts';
import type { Focus } from '../store/store';

export type MapMarker = {
  id: string;
  name: string;
  lat: number;
  lon: number;
  glyph?: string;
  photo?: Person;
  battery?: number;
  stay?: string;
  selected?: boolean;
};

function marker(id: string, name: string, key: PlaceKey, glyph: string): MapMarker {
  const { lat, lon } = places[key];
  return { id, name, lat, lon, glyph };
}

export function makeScene(data: Data, track: Track, f: Focus | null, reset: number, now = Date.now()) {
  const circle = own(data),
    hidden = circle.pause || circle.bubbleUntil > now;
  const mode = f?.kind ?? 'family';
  const pins: MapMarker[] = [];
  let path: number[][] = [],
    radius = 0;
  if (f?.kind === 'route') {
    const line = f.fromMe ? (hidden ? null : route('casa', people[f.p].place)) : trip(f.p, f.day);
    if (line) {
      path = line.coordinates;
      const [a, b] = [path[0], path[path.length - 1]];
      pins.push(
        { id: 'start', name: 'Partida', lon: a[0], lat: a[1], glyph: 'circle.fill' },
        { id: 'end', name: 'Chegada', lon: b[0], lat: b[1], glyph: 'flag.checkered' },
      );
    }
  } else if (f?.kind === 'spot') {
    pins.push(marker('focus', f.title, f.key, f.taskId ? 'flag.fill' : f.tagId ? 'tag.fill' : 'mappin'));
    radius = circle.fences.find((x) => x.id === f.fenceId)?.radius ?? 0;
  } else if (f?.kind === 'profile' || track === 'Pessoas') {
    for (const id of active(data).members) {
      const who = people[id];
      if (id === 'me' && circle.pause) continue;
      if (id === 'me' && hidden) {
        pins.push({
          ...marker('privacy', 'Bolha ativa', 'casa', 'circle.dashed'),
          lat: -30.028,
          lon: -51.169,
          selected: f?.kind === 'profile' && f.p === 'me',
        });
        continue;
      }
      const { lat, lon } = places[who.place];
      pins.push({
        id: 'p:' + id,
        photo: id,
        name: titleFor(id, data),
        lat,
        lon,
        battery: who.level,
        selected: f?.kind === 'profile' && f.p === id,
        stay: ago(who.since),
      });
    }
    if (f?.kind === 'profile') {
      const pin = pins.find((x) => x.selected || (f.p === 'me' && x.id === 'privacy'));
      if (pin)
        return {
          key: [data.current, reset, mode, f.p, hidden].join(':'),
          mode,
          pins: [pin, ...pins.filter((x) => x !== pin)],
          path,
          radius: pin.id === 'privacy' ? 1100 : 36,
        };
    }
    if (!f && !hidden && circle.prefs.roads) {
      const mission = circle.tasks.find((x) => !x.done);
      if (mission) path = route('casa', mission.place)?.coordinates ?? [];
    }
  } else if (track === 'Locais') {
    for (const x of circle.fences) pins.push(marker('f:' + x.id, x.title, x.key, 'house.fill'));
  } else if (track === 'Agenda') {
    for (const x of circle.tasks)
      if (!x.done) pins.push(marker('q:' + x.id, x.title, x.place, 'flag.fill'));
  } else {
    for (const x of circle.tags)
      if (x.type === (track === 'Itens' ? 'item' : 'pet'))
        pins.push(marker('t:' + x.id, x.title, x.place, x.type === 'pet' ? 'pawprint.fill' : 'key.fill'));
  }
  const key = [data.current, reset, mode, track, hidden, pins.map((x) => x.id).join(',')].join(':');
  return { key, mode, pins, path, radius };
}
