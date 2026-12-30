// Prints how far and how much each rock travels at each called weight, swept and unswept.
import { IceMemory } from '../game/src/ice-memory.js';
import { createStone, launch, rehearse } from '../game/src/physics.js';
import { speedForWeight, callForWeight } from '../game/src/weights.js';
const ice = new IceMemory();
const row = (rock, w, sweep) => {
  const s = createStone(0, rock); launch(s, speedForWeight(w), 0, 1);
  const { runner, path } = rehearse([], ice, s, { sweep, path: true });
  return `${rock.padEnd(9)} ${callForWeight(w).name.padEnd(11)} w=${w} v=${speedForWeight(w).toFixed(2)} x=${runner.x.toFixed(2)} y=${runner.y.toFixed(2)} ${runner.exit ?? ''}`;
};
for (const w of [0.1, 0.2, 0.35, 0.42, 0.55, 0.8, 1]) console.log(row('granite', w), '| swept', row('granite', w, { power: 1, side: 0 }).slice(38), '| +side', row('granite', w, { power: 1, side: 1 }).slice(38), '| -side', row('granite', w, { power: 1, side: -1 }).slice(38));
for (const rock of ['basalt', 'slate', 'soapstone']) console.log(row(rock, 0.38));
const t = performance.now(); for (let i = 0; i < 200; i++) row('granite', 0.38); console.log('ms per rehearsal', ((performance.now() - t) / 200).toFixed(3));
