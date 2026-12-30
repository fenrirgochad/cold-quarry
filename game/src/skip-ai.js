// The computer skip. It lists the shots worth calling, solves the broom and weight for each by
// rehearsing them on the real ice, and keeps the one that leaves the best house.
import { PHYSICS, SHEET, STONE_RADIUS } from './config.js';
import { ROCK_ORDER } from './rocks.js';
import { createStone, launch, rehearse } from './physics.js';
import { speedForWeight, weightForSpeed } from './weights.js';
import { breaksGuardRule, countingStones, distanceToButton, inHouse, isGuard, scoreEnd } from './rules.js';

export const SKIPS = {
  novice: { name: 'Junior', speedError: 0.085, broomError: 0.3, samples: 1, blunder: 1.0, sweeps: 0.3 },
  club: { name: 'Club', speedError: 0.044, broomError: 0.14, samples: 2, blunder: 0.6, sweeps: 0.6 },
  champion: { name: 'Master', speedError: 0.013, broomError: 0.04, samples: 4, blunder: 0.04, sweeps: 1 },
};

const HIT_WEIGHTS = [0.78, 0.92];

function throwStone(team, shot) {
  const stone = createStone(team, shot.rock);
  launch(stone, shot.speed, shot.broomY, shot.turn);
  return stone;
}

// Finds the broom (and, for a draw, the speed) that brings an undisturbed stone to the target.
function solve(shot, ice, team) {
  let { speed } = shot;
  let broomY = shot.targetY - shot.turn * 1.1;
  for (let i = 0; i < 4; i++) {
    const stone = throwStone(team, { ...shot, speed, broomY });
    const { runner } = rehearse([], ice, stone, shot.hit ? { stopAtX: shot.targetX } : {});
    broomY += shot.targetY - runner.y;
    if (!shot.hit) {
      const miss = shot.targetX - runner.x;
      speed += (miss * PHYSICS.glide) / speed;
    }
  }
  return { ...shot, speed, broomY: Math.max(-2.3, Math.min(2.3, broomY)) };
}

function listTargets(stones, team, hasHammer, stonesLeft) {
  const targets = [
    { name: 'Draw to the button', targetX: SHEET.teeX, targetY: 0 },
    { name: 'Draw the four-foot', targetX: SHEET.teeX - 0.5, targetY: 0.3 },
    { name: 'Draw the four-foot', targetX: SHEET.teeX - 0.5, targetY: -0.3 },
  ];
  const mine = stones.filter((stone) => !stone.out && stone.team === team);
  const theirs = stones.filter((stone) => !stone.out && stone.team !== team);
  if (stonesLeft > 11) {
    if (hasHammer) {
      targets.push({ name: 'Corner guard', targetX: 34.6, targetY: 1.35, bonus: 0.35 }, { name: 'Corner guard', targetX: 34.6, targetY: -1.35, bonus: 0.35 });
    } else {
      targets.push({ name: 'Centre guard', targetX: 34.7, targetY: 0, bonus: 0.65 });
    }
  }
  const best = countingStones(stones)[0];
  if (best && best.team === team && stonesLeft > 1) {
    targets.push({ name: 'Guard the shot stone', targetX: Math.min(best.x - 2.1, 35.6), targetY: best.y * 0.9 });
  }
  if (best && best.team !== team) {
    targets.push({ name: 'Freeze', targetX: best.x - STONE_RADIUS * 2 - 0.02, targetY: best.y });
  }
  for (const guard of stones.filter(isGuard)) {
    if (Math.abs(guard.y) < 1.5) targets.push({ name: 'Come around the guard', targetX: SHEET.teeX - 0.2, targetY: guard.y * 0.75, bonus: 0.45 });
  }
  for (const stone of theirs) {
    for (const weight of HIT_WEIGHTS) {
      const name = weight > 0.85 ? 'Peel' : inHouse(stone) ? 'Take-out' : 'Clear the guard';
      targets.push({ name, hit: true, speed: speedForWeight(weight), targetX: stone.x - STONE_RADIUS * 2, targetY: stone.y });
    }
  }
  for (const stone of mine.filter(isGuard)) {
    targets.push({ name: 'Raise', hit: true, speed: speedForWeight(0.5), targetX: stone.x - STONE_RADIUS * 2, targetY: stone.y });
  }
  return targets;
}

// What a finished house is worth to a team, in rough points.
export function judgeHouse(stones, team, hasHammer, stonesLeft) {
  const result = scoreEnd(stones);
  const sign = result.team === team ? 1 : -1;
  if (stonesLeft === 0) {
    if (result.team === null) return hasHammer ? 0.35 : -0.35;
    const wasted = result.team === team && hasHammer && result.points === 1 ? 0.45 : 0;
    return sign * result.points - wasted;
  }
  let value = result.team === null ? 0 : sign * result.points * 0.8;
  const guardsHelp = stonesLeft > 3;
  for (const stone of stones) {
    if (stone.out) continue;
    const side = stone.team === team ? 1 : -1;
    if (inHouse(stone)) value += side * 0.4 * (1 - distanceToButton(stone) / 2.1);
    else if (isGuard(stone)) value += side * (guardsHelp ? 0.05 + 0.03 * stonesLeft : -0.04);
  }
  const shot = result.counting[0];
  if (shot) {
    const covered = stones.some((stone) => isGuard(stone) && Math.abs(stone.y - shot.y) < 0.4);
    if (covered) value += sign * 0.45;
  }
  return value;
}

// A generator, so the game can spread the thinking over several frames.
export function* planShot(situation, skill, random) {
  const { stones, ice, team, rack, hasHammer, stonesLeft, thrown } = situation;
  const rocks = ROCK_ORDER.filter((key) => rack[key] > 0);
  let best = null;
  for (const target of listTargets(stones, team, hasHammer, stonesLeft)) {
    for (const rock of rocks) {
      if (rock === 'soapstone' && target.hit) continue;
      if (rock === 'basalt' && !target.hit && rocks.length > 1) continue;
      for (const turn of [1, -1]) {
        const shot = solve({ speed: speedForWeight(0.38), ...target, rock, turn }, ice, team);
        let value = 0;
        for (let i = 0; i < skill.samples + 1; i++) {
          const tried = i === 0 ? shot : disturb(shot, skill, random);
          const { board, runner } = rehearse(stones, ice, throwStone(team, tried));
          value += breaksGuardRule(stones, board, team, thrown) ? -4 : judgeHouse(board, team, hasHammer, stonesLeft - 1);
          if (i === 0) shot.rest = { x: runner.x, y: runner.y, out: runner.out };
        }
        value = value / (skill.samples + 1) + random.bell(skill.blunder);
        if (stonesLeft > 3) value += target.bonus ?? 0;
        if (rock !== 'granite') value -= 0.1;
        if (!best || value > best.value) best = { ...shot, value };
        yield best;
      }
    }
  }
  return { ...best, weight: weightForSpeed(best.speed) };
}

export function disturb(shot, skill, random) {
  return { ...shot, speed: shot.speed + random.bell(skill.speedError), broomY: shot.broomY + random.bell(skill.broomError) };
}

// Should the brooms go down? Compares where the stone ends with and without them.
export function chooseSweep(stones, ice, stone, plan) {
  if (plan.hit) {
    const miss = (sweep) => {
      const { runner } = rehearse([], ice, stone, { sweep, stopAtX: plan.targetX });
      return Math.abs(runner.y - plan.targetY) + (runner.x < plan.targetX - 0.05 ? 3 : 0);
    };
    return bestSweep(miss, 0.05);
  }
  const others = stones.filter((candidate) => candidate !== stone);
  const miss = (sweep) => {
    const { runner } = rehearse(others, ice, stone, { sweep });
    return Math.hypot(runner.x - plan.rest.x, (runner.y - plan.rest.y) * 1.3) + (runner.out && !plan.rest.out ? 4 : 0);
  };
  return bestSweep(miss, 0.12);
}

function bestSweep(miss, margin) {
  let choice = null;
  let least = miss(null) - margin;
  for (const side of [0, 1, -1]) {
    const sweep = { power: 0.9, side };
    const result = miss(sweep);
    if (result < least) {
      least = result;
      choice = sweep;
    }
  }
  return choice;
}
