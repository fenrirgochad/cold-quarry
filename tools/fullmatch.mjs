// Runs complete matches through Match itself, a scripted player against the computer, to the handshake.
import { Match } from '../game/src/match.js';
const [seed = '1', ends = '2', rules = 'quarry', players = '1'] = process.argv.slice(2);
const seen = {}; let turns = 0;
const m = new Match({ players: +players, skill: 'novice', ends: +ends, rules, seed: +seed }, (k) => { seen[k] = (seen[k] ?? 0) + 1; });
for (let i = 0; i < 600000 && m.phase !== 'matchOver'; i++) {
  if (m.phase === 'aim') { turns++; m.chooseRock(['granite', 'basalt', 'slate', 'soapstone'][turns % 4]); m.aim.broomY = -1.2 * m.aim.turn + Math.sin(turns) * 0.4; m.startCharge(); }
  if (m.phase === 'charge' && m.charge > 0.34 + (turns % 5) * 0.03) m.release();
  if (m.phase === 'endOver') { const racks = m.racks.flatMap((r) => Object.values(r)); if (racks.some((n) => n !== 0)) throw new Error('rack not empty'); m.continueMatch(); }
  m.update(1 / 60, { down: i % 200 < 40, side: 0 }, true);
}
const sums = m.endScores.reduce((t, e) => [t[0] + e[0], t[1] + e[1]], [0, 0]);
console.log(JSON.stringify({ seed, ends, rules, players, phase: m.phase, totals: m.totals, agree: sums.join() === m.totals.join(), endScores: m.endScores.join(' | '), turns, seen }));
