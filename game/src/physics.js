// How stones slide, curl, answer the brooms and knock into each other.
import { PHYSICS, SHEET, STONE_RADIUS } from './config.js';
import { ROCKS } from './rocks.js';

let nextId = 1;

export function createStone(team, rock, x = SHEET.releaseX, y = 0) {
  return { id: nextId++, team, rock, x, y, vx: 0, vy: 0, turn: 0, spin: 0, angle: 0, out: false, moving: false };
}

export function cloneStones(stones) {
  return stones.map((stone) => ({ ...stone }));
}

export function launch(stone, speed, aimY, turn) {
  const dx = SHEET.teeX - stone.x;
  const dy = aimY - stone.y;
  const length = Math.hypot(dx, dy);
  stone.vx = (dx / length) * speed;
  stone.vy = (dy / length) * speed;
  stone.turn = turn;
  stone.spin = turn * 0.75;
  stone.moving = true;
}

function slide(stone, ice, sweep, dt) {
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < PHYSICS.restSpeed) {
    stone.vx = stone.vy = stone.spin = 0;
    stone.moving = false;
    return;
  }
  const rock = ROCKS[stone.rock];
  const lane = ice.polishAt(stone.x, stone.y);
  const power = sweep ? sweep.power : 0;
  const steer = sweep ? sweep.side * power : 0;
  const drag = PHYSICS.glide * rock.drag * (1 - PHYSICS.laneGlide * lane) * (1 - PHYSICS.sweepGlide * power);
  const wake = 1 / (PHYSICS.curlSoftness + speed);
  const hold = (1 - PHYSICS.laneHold * lane) * (1 - PHYSICS.sweepHold * power);
  const pull = (stone.turn * PHYSICS.curl * rock.curl * hold + PHYSICS.sweepSteer * steer) * wake;
  const ux = stone.vx / speed;
  const uy = stone.vy / speed;
  const slower = Math.max(0, speed - drag * dt);
  stone.vx = ux * slower - uy * pull * dt;
  stone.vy = uy * slower + ux * pull * dt;
  stone.x += stone.vx * dt;
  stone.y += stone.vy * dt;
  stone.angle += stone.spin * dt;
  stone.spin *= 1 - 0.018 * dt;
}

function collide(a, b, onHit) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const reach = STONE_RADIUS * 2;
  const squared = dx * dx + dy * dy;
  if (squared >= reach * reach || squared === 0) return;
  const distance = Math.sqrt(squared);
  const nx = dx / distance;
  const ny = dy / distance;
  const massA = ROCKS[a.rock].mass;
  const massB = ROCKS[b.rock].mass;
  const total = massA + massB;
  const overlap = reach - distance;
  a.x -= nx * overlap * (massB / total);
  a.y -= ny * overlap * (massB / total);
  b.x += nx * overlap * (massA / total);
  b.y += ny * overlap * (massA / total);
  const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (closing <= 0) return;
  const bounce = Math.min(ROCKS[a.rock].bounce, ROCKS[b.rock].bounce);
  const impulse = ((1 + bounce) * closing) / (1 / massA + 1 / massB);
  // The running bands grip a little, so an off-centre hit also throws sideways.
  const slip = (a.vx - b.vx) * -ny + (a.vy - b.vy) * nx;
  const grip = Math.max(-0.06 * impulse, Math.min(0.06 * impulse, slip * 0.3));
  a.vx -= (nx * impulse - ny * grip) / massA;
  a.vy -= (ny * impulse + nx * grip) / massA;
  b.vx += (nx * impulse - ny * grip) / massB;
  b.vy += (ny * impulse + nx * grip) / massB;
  b.moving = true;
  a.moving = true;
  b.turn = b.turn * 0.3 - a.turn * 0.25;
  b.spin = b.spin * 0.4 - a.spin * 0.35;
  a.turn *= 0.6;
  a.spin *= 0.6;
  if (onHit) onHit(a, b, closing);
}

function leavePlay(stone) {
  const offSide = Math.abs(stone.y) + STONE_RADIUS > SHEET.halfWidth;
  const offBack = stone.x - STONE_RADIUS > SHEET.backX;
  const hogged = !stone.moving && stone.x - STONE_RADIUS <= SHEET.hogX;
  if (offSide || offBack || hogged) {
    stone.out = true;
    stone.moving = false;
    stone.vx = stone.vy = 0;
    stone.exit = hogged ? 'hogged' : offSide ? 'side' : 'back';
  }
}

// Advances every stone by dt. `sweep` acts on `sweptStone` alone. Returns true while anything moves.
export function advance(stones, ice, dt, sweptStone = null, sweep = null, onHit = null) {
  let active = false;
  for (const stone of stones) {
    if (stone.out || !stone.moving) continue;
    slide(stone, ice, stone === sweptStone ? sweep : null, dt);
    leavePlay(stone);
  }
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (a.out) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (b.out || (!a.moving && !b.moving)) continue;
      if (a.moving) collide(a, b, onHit);
      else collide(b, a, onHit);
    }
    if (a.moving) active = true;
  }
  return active || stones.some((stone) => stone.moving && !stone.out);
}

// Plays a delivery to its end on a copy of the board. The planner and the aim line both use it.
export function rehearse(stones, ice, stone, options = {}) {
  const board = cloneStones(stones);
  const runner = { ...stone };
  board.push(runner);
  const path = options.path ? [{ x: runner.x, y: runner.y }] : null;
  let firstHit = null;
  let ticks = 0;
  const onHit = (a, b) => {
    if (!firstHit) firstHit = { x: runner.x, y: runner.y, id: a === runner ? b.id : a.id };
  };
  while (advance(board, ice, PHYSICS.planStep, runner, options.sweep ?? null, onHit) && ticks < 3000) {
    ticks++;
    if (path && ticks % 8 === 0 && !firstHit) path.push({ x: runner.x, y: runner.y });
    if (options.stopAtX && runner.x >= options.stopAtX) break;
  }
  if (path && !firstHit) path.push({ x: runner.x, y: runner.y });
  if (path && firstHit) path.push(firstHit);
  return { board, runner, path, firstHit };
}
