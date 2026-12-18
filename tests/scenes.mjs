import { writeFileSync } from 'node:fs';
import { seed } from '../src/domains/model.ts';
import { makeScene } from '../src/domains/mapScene.ts';
import earth from '../src/data/earth.json' with { type: 'json' };

// Generate fixtures from the same state and geographic inputs as the iOS bridge.
const demo = seed(1797543600000);
const scenes = [null, { kind: 'profile', p: 'lia' }, { kind: 'route', p: 'lia', day: 0 }];
for (const [i, focus] of scenes.entries()) {
  const payload = {
    ...makeScene(demo, 'Pessoas', focus, i),
    grid: earth.grid,
    top: 116,
    bottom: 78,
    dark: false,
    labels: true,
    satellite: false,
    haptics: false,
  };
  writeFileSync(process.argv[2] + '/case' + i + '.json', JSON.stringify(payload));
}
