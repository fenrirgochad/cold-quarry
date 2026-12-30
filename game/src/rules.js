// The rules of an end: who is in play, who lies shot, what an end is worth, and the guard rule.
import { SHEET, STONE_RADIUS } from './config.js';

const PROTECTED_STONES = 5;

export function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.teeX, stone.y);
}

export function inHouse(stone) {
  return !stone.out && distanceToButton(stone) < SHEET.ringRadii[0] + STONE_RADIUS;
}

export function isGuard(stone) {
  return !stone.out && !inHouse(stone) && stone.x < SHEET.teeX && stone.x > SHEET.hogX;
}

// The stones that count right now, nearest the button first: one team's only.
export function countingStones(stones) {
  const order = stones.filter(inHouse).sort((a, b) => distanceToButton(a) - distanceToButton(b));
  if (order.length === 0) return [];
  const stop = order.findIndex((stone) => stone.team !== order[0].team);
  return stop === -1 ? order : order.slice(0, stop);
}

export function scoreEnd(stones) {
  const counting = countingStones(stones);
  return counting.length === 0 ? { team: null, points: 0, counting } : { team: counting[0].team, points: counting.length, counting };
}

// Until five stones are thrown, a rival's guard may be bumped but never knocked out of play.
export function breaksGuardRule(before, after, thrower, thrownSoFar) {
  if (thrownSoFar >= PROTECTED_STONES) return false;
  return before.some((stone) => {
    if (stone.team === thrower || !isGuard(stone)) return false;
    const now = after.find((candidate) => candidate.id === stone.id);
    return !now || now.out;
  });
}

// The hammer goes to the side that did not score; a blank end leaves it where it was.
export function nextHammer(result, hammer) {
  return result.team === null ? hammer : 1 - result.team;
}
