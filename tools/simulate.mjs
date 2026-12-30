// Plays whole ends between two computer skips with no browser, to check rules, balance and speed.
import { PHYSICS } from '../game/src/config.js';
import { IceMemory } from '../game/src/ice-memory.js';
import { advance, cloneStones, createStone, launch } from '../game/src/physics.js';
import { SKIPS, chooseSweep, disturb, planShot } from '../game/src/skip-ai.js';
import { breaksGuardRule, nextHammer, scoreEnd } from '../game/src/rules.js';
import { freshRack } from '../game/src/rocks.js';
import { createRandom } from '../game/src/random.js';
const [levelA = 'club', levelB = 'club', ends = '12', seed = '1', rules = 'quarry'] = process.argv.slice(2);
const random = createRandom(+seed); const skills = [SKIPS[levelA], SKIPS[levelB]];
let hammer = 1, score = [0, 0], blanks = 0, steals = 0, hogged = 0, thrownAll = 0, worst = 0, fouls = 0; const names = {};
for (let end = 0; end < +ends; end++) {
  const ice = new IceMemory(); let stones = []; const racks = [freshRack(rules), freshRack(rules)];
  for (let n = 0; n < 16; n++) {
    const team = n % 2 === 0 ? 1 - hammer : hammer; const t0 = performance.now();
    const gen = planShot({ stones, ice, team, rack: racks[team], hasHammer: team === hammer, stonesLeft: 16 - n, thrown: n }, skills[team], random);
    let r; do r = gen.next(); while (!r.done); worst = Math.max(worst, performance.now() - t0);
    const plan = r.value, shot = disturb(plan, skills[team], random); racks[team][plan.rock]--; names[plan.name] = (names[plan.name] ?? 0) + 1;
    const before = cloneStones(stones); const s = createStone(team, plan.rock); launch(s, shot.speed, shot.broomY, shot.turn); stones.push(s);
    let sweep = null, k = 0;
    do { if (k++ % 72 === 0) sweep = s.x > 10 && random.next() < skills[team].sweeps ? chooseSweep(stones, ice, s, plan) : null; if (s.moving && k % 6 === 0) ice.rub(s.x, s.y, 0.2, sweep ? 0.03 : 0.008); } while (advance(stones, ice, PHYSICS.step, s, sweep) && k < 20000);
    thrownAll++; if (s.exit === 'hogged') hogged++;
    if (breaksGuardRule(before, stones, team, n)) { stones = before; fouls++; }
    stones = stones.filter((x) => !x.out);
  }
  const res = scoreEnd(stones); if (res.team === null) blanks++; else { score[res.team] += res.points; if (res.team !== hammer) steals++; } hammer = nextHammer(res, hammer);
}
console.log(JSON.stringify({ levelA, levelB, ends: +ends, score, blanks, steals, hogged, thrownAll, fouls, worstPlanMs: Math.round(worst), names }));
