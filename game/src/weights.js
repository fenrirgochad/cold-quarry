// The weight of a shot, in the words a skip would call it, and the speed each one needs.
import { PHYSICS, SHEET } from './config.js';

const DRAW_SHARE = 0.62; // the lower part of the meter covers guards and draws, where touch matters
const SHORTEST = 31;
const LONGEST = 43;
const HARDEST = 4.4;

const speedToStopAt = (x) => Math.sqrt(2 * PHYSICS.glide * (x - SHEET.releaseX));

export function speedForWeight(weight) {
  const w = Math.max(0, Math.min(1, weight));
  if (w <= DRAW_SHARE) return speedToStopAt(SHORTEST + (LONGEST - SHORTEST) * (w / DRAW_SHARE));
  const firm = speedToStopAt(LONGEST);
  return firm + ((w - DRAW_SHARE) / (1 - DRAW_SHARE)) * (HARDEST - firm);
}

export function weightForSpeed(speed) {
  const firm = speedToStopAt(LONGEST);
  if (speed <= firm) {
    const x = SHEET.releaseX + (speed * speed) / (2 * PHYSICS.glide);
    return Math.max(0, ((x - SHORTEST) / (LONGEST - SHORTEST)) * DRAW_SHARE);
  }
  return Math.min(1, DRAW_SHARE + ((speed - firm) / (HARDEST - firm)) * (1 - DRAW_SHARE));
}

export const WEIGHT_CALLS = [
  { from: 0, name: 'Hogged', short: 'HOG' },
  { from: 0.075, name: 'Guard', short: 'GUARD' },
  { from: 0.27, name: 'Draw', short: 'DRAW' },
  { from: 0.48, name: 'Back ring', short: 'BACK' },
  { from: 0.62, name: 'Hack weight', short: 'HACK' },
  { from: 0.74, name: 'Take-out', short: 'HIT' },
  { from: 0.9, name: 'Peel', short: 'PEEL' },
];

export function callForWeight(weight) {
  let call = WEIGHT_CALLS[0];
  for (const candidate of WEIGHT_CALLS) if (weight >= candidate.from) call = candidate;
  return call;
}
