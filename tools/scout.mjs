// Looks for seeds whose staged moments show a full, balanced house. usage: node tools/scout.mjs <moment> <from> <to>
import { stageShot } from '../game/src/staging.js';
import { inHouse, isGuard } from '../game/src/rules.js';
const [name, from, to] = process.argv.slice(2);
const nothing = () => {};
const scene = { camera: { jump: nothing }, ice: { track: nothing }, effects: { update: nothing, clear: nothing } };
const found = [];
for (let seed = +from; seed < +to; seed++) {
  const m = stageShot(name, seed, scene, nothing, nothing);
  const house = m.stones.filter((s) => !s.out && inHouse(s)); const teams = [0, 1].map((t) => house.filter((s) => s.team === t).length);
  const close = Math.abs(m.totals[0] - m.totals[1]);
  found.push({ seed, rank: Math.min(...teams) * 3 + house.length + m.stones.filter(isGuard).length - close * 0.6, teams, guards: m.stones.filter(isGuard).length, totals: m.totals.join('-'), end: m.endScores.length, rocks: new Set(m.stones.map((s) => s.rock)).size });
}
found.sort((a, b) => b.rank - a.rank); console.log(name, JSON.stringify(found.slice(0, 3)));
