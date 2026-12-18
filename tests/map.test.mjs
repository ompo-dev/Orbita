import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { active, own, seed, change, selectGroup, send, people } from '../src/domains/model.ts';
import { places } from '../src/domains/geo.ts';
import { route, trip } from '../src/data/trips.ts';
import { makeScene } from '../src/domains/mapScene.ts';

const now = 1797543600000;
const s = seed(now);
const home = (data = s) => makeScene(data, 'Pessoas', null, 0, now);
const profile = (id, data = s) => makeScene(data, 'Pessoas', { kind: 'profile', p: id }, 1, now);

test('the focused member leads the camera but the others are available for edge controls', () => {
  for (const id of active(s).members) {
    const { pins, radius } = profile(id);
    assert.equal(pins[0].id, 'p:' + id);
    assert.equal(pins.filter((p) => p.selected).length, 1);
    assert.deepEqual(pins.map((p) => p.photo).sort(), [...active(s).members].sort());
    assert.equal(pins[0].lat, places[people[id].place].lat);
    assert.equal(pins[0].battery, people[id].level);
    assert.ok(pins[0].stay && radius > 0);
  }
});
test('a profile from a different circle does not appear on the map', () => {
  const crew = selectGroup(s, 'crew', now);
  assert(!home(crew).pins.some((x) => x.photo === 'leo'));
  assert(home(crew).pins.some((x) => x.photo === 'lia'));
  assert(home(crew).pins.some((x) => x.photo === 'gui'));
});
test('privacy and pause suppress exact location and mission line', () => {
  const approx = change(s, { bubbleUntil: now + 1000 });
  assert(!home(approx).pins.find((p) => p.photo === 'me'));
  assert.notEqual(profile('me', approx).pins[0].lon, places.casa.lon);
  assert.equal(home(approx).path.length, 0);
  assert.equal(home(change(s, { pause: true })).pins.length, active(s).members.length - 1);
  assert.equal(home(change(s, { pause: true })).path.length, 0);
  assert.equal(home(change(s, { prefs: { ...own(s).prefs, roads: false } })).path.length, 0);
});
test('mission follows the full route, in geographic coordinate order', () => {
  const road = home().path;
  assert(road.length > 250);
  assert(Math.abs(road[0][0] - places.casa.lon) < 0.003);
  assert(Math.abs(road.at(-1)[1] - places.cafe.lat) < 0.003);
  for (const [lon, lat] of road) assert(lon < -50 && lon > -52 && lat > -31 && lat < -29);
});
test('every replay follows its recorded road in either direction without mutating source', () => {
  for (const person of Object.keys(people))
    for (let day = 0; day < 3; day++) {
      const record = trip(person, day);
      assert.ok(record.coordinates.length > 250);
      const rev = route(record.end, record.start);
      assert.deepEqual(rev.coordinates.toReversed(), record.coordinates);
      const { pins, path } = makeScene(s, 'Pessoas', { kind: 'route', p: person, day }, day, now);
      assert.deepEqual([pins[0].lon, pins[0].lat], path[0]);
      assert.deepEqual([pins[1].lon, pins[1].lat], path.at(-1));
      assert.equal(path.length, record.points.length);
    }
});
test('markers and meter radii match each item and place', () => {
  for (const [tab, n] of [
    ['Itens', 2],
    ['Pets', 1],
    ['Locais', 3],
    ['Agenda', 2],
  ]) {
    const m = makeScene(s, tab, null, 0, now);
    assert.equal(m.pins.length, n);
    assert.equal(m.path.length, 0);
  }
  for (const f of own(s).fences) {
    const m = makeScene(s, 'Locais', { kind: 'spot', title: f.title, key: f.key, fenceId: f.id }, 1, now);
    assert.equal(m.radius, f.radius);
  }
});
test('the globe has real land in South America and ocean in the Atlantic and Pacific', () => {
  const { grid } = JSON.parse(readFileSync('src/data/earth.json'));
  assert.equal(grid.length, 180 * 90);
  const sample = (lon, lat) => Number(grid[Math.floor((90 - lat) / 2) * 180 + Math.floor((180 + lon) / 2)]);
  assert(sample(-54, -14) >= 2);
  assert(sample(-130, 0) < 2);
  assert(sample(-20, -27) < 2);
  assert.equal(sample(20, -88), 5);
});
test('a reaction survives a restore and is scoped to one person in the current circle', () => {
  const text = '❤️ Te amo!';
  const n = JSON.parse(JSON.stringify(send(s, 'lia', text, now)));
  assert.equal(n.inbox[0].body, text);
  assert.equal(n.inbox[0].to, 'lia');
  assert.equal(n.inbox[0].group, s.current);
  assert.deepEqual(home(n).pins, home().pins);
});
