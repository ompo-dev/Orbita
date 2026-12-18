import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  seed,
  selectGroup,
  createGroup,
  join,
  expire,
  checkIn,
  triggerSOS,
  active,
  own,
  send,
  member,
  change,
  validate,
  tripFor,
  all,
  historyDays,
} from '../src/domains/model.ts';
import { locate, along, project, places } from '../src/domains/geo.ts';
const now = 1797543600000;
const s = seed(now);
test('first launch loads an offline demo with no update endpoint', () => {
  const cfg = JSON.parse(readFileSync('app.json')).expo;
  assert.equal(cfg.extra.mock, true);
  assert.equal(cfg.updates.enabled, false);
  assert(!cfg.updates.url);
  assert.equal(cfg.ios.bundleIdentifier, 'app.ompodev.orbita');
  assert.equal(active(s).members.length, 3);
});
test('snapshot round-trip', () => assert.deepEqual(validate(JSON.parse(JSON.stringify(s))), s));
test('corrupt snapshots fail before replacing a good one', () => {
  assert.throws(() => validate({ ...s, current: 'gone' }));
  assert.throws(() => validate(change(s, { tags: [{ place: 'unknown' }] })));
});
test('privacy and alerts are per circle', () => {
  const next = change(s, { pause: true, alerts: { lia: false } });
  assert(!own(selectGroup(next, 'crew')).pause);
  assert.equal(own(s).alerts.lia, true);
  assert.throws(() => checkIn(next, now));
});
test('private bubble stops check-in until expiry', () => {
  const a = change(s, { bubbleUntil: now + 15 * 60000 });
  assert.throws(() => checkIn(a, now));
  assert.equal(checkIn(a, now + 16 * 60000).inbox.length, s.inbox.length + 1);
});
test('contact is mandatory for simulated SOS', () => {
  assert.throws(() => triggerSOS(s));
  assert.throws(() => triggerSOS(change(s, { contact: 'gui' })));
});
test('SOS stays in the local inbox', () => {
  const t = triggerSOS(change(s, { contact: 'lia' }), now);
  assert.match(t.inbox[0].body, /Simulação de SOS/);
  assert.equal(t.inbox[0].to, 'lia');
});
test('a mock message cannot cross circles', () => {
  assert.throws(() => send(s, 'gui', 'oi'));
  assert.throws(() => send(s, 'lia', ' '));
  assert.throws(() => send(s, 'lia', 'x'.repeat(361)));
});
test('messages stored by newest first with trimmed text', () => {
  const next = send(s, 'lia', '  oi  ', now);
  assert.equal(next.inbox[0].body, 'oi');
  assert.equal(next.inbox[0].group, 'home');
});
test('create and add once', () => {
  const next = member(member(createGroup(s, 'Trabalho', false, now), 'gui'), 'gui');
  assert.deepEqual(active(next).members, ['me', 'gui']);
  assert.equal(active(join(s, 'casa24')).id, 'home');
});
test('invalid names and codes rejected', () => {
  assert.throws(() => createGroup(s, 'Família', false, now));
  assert.throws(() => createGroup(s, '  ', true, now));
  assert.throws(() => join(s, 'xxxxxx'));
});
test('24 h group and its messages expire together', () => {
  const next = send(join(s, 'praia7', now), 'gui', 'Vamos!', now);
  assert.equal(active(next).title, 'Praia');
  assert.equal(expire(next, now + 86399999), next);
  assert.deepEqual(expire(next, now + 86400000), s);
});
test('every demo marker is in the stored metro extract', () => {
  for (const id of Object.keys(places)) {
    const { x, y } = locate(id);
    assert(Math.abs(x) < 0.45 && Math.abs(y) < 0.45);
  }
});
test('all simulated drives use a valid local route', () => {
  const routes = JSON.parse(readFileSync('src/data/routes.json', 'utf8'));
  for (const p of all)
    for (let i = 0; i < historyDays.Gold; i++) {
      const t = tripFor(p, i),
        direct = routes[t.start + '-' + t.end],
        r = direct ?? routes[t.end + '-' + t.start];
      assert(r.km > 0 && r.minutes > 0 && r.points.length > 1);
      const points = r.points.map(([lon, lat]) => project(lon, lat));
      if (!direct) points.reverse();
      const start = locate(t.start),
        end = locate(t.end);
      assert(Math.hypot(points[0].x - start.x, points[0].y - start.y) < 0.006);
      assert(Math.hypot(points.at(-1).x - end.x, points.at(-1).y - end.y) < 0.006);
      for (const v of [0, 0.1, 0.7, 1]) assert(Number.isFinite(along(points, v).heading));
    }
});
test('playback uses length, skips duplicates and clamps', () => {
  const points = [
    { x: 0, y: 0 },
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 2 },
  ];
  assert.equal(along(points, 0.5).x, 6);
  assert.equal(along(points, 2).y, 2);
  assert.equal(along(points, -1).x, 0);
});
