// The skip's bench: rock rack, weight meter, handle, stamina, the whole-sheet map and the calls.
import { SHEET, STONE_RADIUS, TEAMS, VIEW } from './config.js';
import { ROCKS, ROCK_ORDER } from './rocks.js';
import { drawStoneAt } from './draw-stones.js';
import { hammerIcon, plank, text } from './scoreboard.js';
import { countingStones } from './rules.js';
import { WEIGHT_CALLS, callForWeight } from './weights.js';

const BENCH_Y = 686;
const BENCH_H = 104;
export const RACK = { x: 16, y: BENCH_Y, slot: 88 };
export const METER = { x: 424, y: BENCH_Y + 42, width: 432, height: 26 };
export const HANDLE = { x: 780, y: BENCH_Y + 6, width: 76, height: 26 };
const MAP = { x: 884, y: BENCH_Y, width: 380 };

export function rackSlotAt(x, y) {
  if (y < RACK.y || y > RACK.y + BENCH_H) return null;
  const slot = Math.floor((x - RACK.x - 6) / RACK.slot);
  return ROCK_ORDER[slot] ?? null;
}

export function overBench(y) {
  return y > BENCH_Y - 4;
}

function drawRack(g, match) {
  const { team } = match;
  const rack = match.racks[team];
  const choosing = match.phase === 'aim' || match.phase === 'charge';
  plank(g, RACK.x, RACK.y, RACK.slot * 4 + 12, BENCH_H);
  ROCK_ORDER.forEach((key, i) => {
    const x = RACK.x + 6 + RACK.slot * (i + 0.5);
    const chosen = key === match.aim.rock && match.phase !== 'slide';
    g.globalAlpha = rack[key] > 0 ? 1 : 0.32;
    if (chosen) {
      g.fillStyle = 'rgba(255,232,178,0.2)';
      g.fillRect(x - RACK.slot / 2 + 3, RACK.y + 5, RACK.slot - 6, BENCH_H - 10);
      g.strokeStyle = TEAMS[team].color;
      g.lineWidth = 2.5;
      g.strokeRect(x - RACK.slot / 2 + 3, RACK.y + 5, RACK.slot - 6, BENCH_H - 10);
    }
    drawStoneAt(g, key, team, x, RACK.y + 38, -0.6, 1.25);
    text(g, ROCKS[key].name, x, RACK.y + 74, 14, '#fff0d2', 'center');
    text(g, `× ${rack[key]}`, x, RACK.y + 91, 14, TEAMS[team].color, 'center');
    if (choosing && match.isHuman()) text(g, String(i + 1), x - 34, RACK.y + 15, 12, '#d9b98d', 'center');
    g.globalAlpha = 1;
  });
}

function drawMeter(g, match) {
  plank(g, METER.x - 24, BENCH_Y, METER.width + 48, BENCH_H);
  const called = match.phase === 'slide' || match.phase === 'settle' ? match.shot.weight : match.aim.weight;
  text(g, 'WEIGHT', METER.x, BENCH_Y + 20, 14, '#d9b98d');
  text(g, callForWeight(called).name, METER.x + 66, BENCH_Y + 20, 21, '#fff3d6');
  const { x, y, width, height } = METER;
  const colors = ['#56616b', '#4f93b5', '#3fb28a', '#8ab04a', '#d9a83a', '#dd7038', '#c33c46'];
  WEIGHT_CALLS.forEach((call, i) => {
    const from = x + call.from * width;
    const to = x + (WEIGHT_CALLS[i + 1]?.from ?? 1) * width;
    g.fillStyle = colors[i];
    g.fillRect(from, y, to - from - 1, height);
    if (i > 0) text(g, call.short, (from + to) / 2, y + height + 14, 12, '#ecd7b4', 'center');
  });
  g.fillStyle = 'rgba(255,255,255,0.18)';
  g.fillRect(x, y, width, 6);
  if (match.phase === 'charge') {
    g.fillStyle = 'rgba(10,8,6,0.45)';
    g.fillRect(x + match.charge * width, y, (1 - match.charge) * width, height);
    g.fillStyle = '#ffffff';
    g.fillRect(x + match.charge * width - 2.5, y - 6, 5, height + 12);
  }
  const mark = x + called * width;
  g.fillStyle = '#fff6df';
  g.strokeStyle = '#1a1009';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(mark, y + 7);
  g.lineTo(mark - 9, y - 9);
  g.lineTo(mark + 9, y - 9);
  g.closePath();
  g.fill();
  g.stroke();
  drawHandle(g, match);
}

function drawHandle(g, match) {
  const turn = match.phase === 'slide' || match.phase === 'settle' ? match.shot.turn : match.aim.turn;
  const cx = HANDLE.x + 62;
  const cy = BENCH_Y + 20;
  text(g, 'CURL', cx - 20, cy, 14, '#d9b98d', 'right');
  g.strokeStyle = '#ffe7ac';
  g.lineWidth = 3.5;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(cx - 14, cy - turn * 7);
  g.quadraticCurveTo(cx + 6, cy - turn * 7, cx + 10, cy + turn * 6);
  g.stroke();
  g.fillStyle = '#ffe7ac';
  g.beginPath();
  g.moveTo(cx + 11, cy + turn * 13);
  g.lineTo(cx + 4, cy + turn * 4);
  g.lineTo(cx + 16, cy + turn * 4);
  g.fill();
}

function drawStamina(g, match) {
  const { x, y, width, height } = METER;
  const live = match.canSweep();
  plank(g, x - 24, BENCH_Y, width + 48, BENCH_H);
  text(g, 'SWEEPERS', x, BENCH_Y + 20, 14, '#d9b98d');
  text(g, `${callForWeight(match.shot.weight).name} · ${ROCKS[match.shot.rock].name}`, x + width, BENCH_Y + 20, 18, '#fff3d6', 'right');
  g.fillStyle = '#1a120b';
  g.fillRect(x, y, width, height);
  const blaze = g.createLinearGradient(x, 0, x + width, 0);
  blaze.addColorStop(0, '#dd7038');
  blaze.addColorStop(0.4, '#ffcf5c');
  blaze.addColorStop(1, '#8ce0c0');
  g.fillStyle = blaze;
  g.fillRect(x + 2, y + 2, (width - 4) * match.stamina, height - 4);
  let hint = 'Stones coming to rest';
  if (match.stone && match.stone.moving && match.stone.x < SHEET.nearHogX) hint = 'Brooms ready past the hog line';
  else if (live && match.isHuman()) hint = 'Hold to sweep: farther and straighter. Aim above or below to bend it';
  else if (match.sweep) hint = 'Sweeping hard!';
  else if (live) hint = 'Watching the line';
  text(g, hint, x + width / 2, y + height + 17, 13.5, '#ecd7b4', 'center', 600);
}

function drawMap(g, match, camera) {
  const inner = { x: MAP.x + 10, y: MAP.y + 30, width: MAP.width - 20, height: 44 };
  plank(g, MAP.x, MAP.y, MAP.width, BENCH_H);
  const scale = inner.width / SHEET.length;
  const mapX = (x) => inner.x + x * scale;
  const mapY = (y) => inner.y + inner.height / 2 + y * scale;
  g.fillStyle = '#cfe6f0';
  g.fillRect(inner.x, inner.y, inner.width, inner.height);
  for (const [i, color] of [[0, '#1d6a96'], [1, '#eef6f9'], [2, '#c2354b']]) {
    g.fillStyle = color;
    g.beginPath();
    g.arc(mapX(SHEET.teeX), mapY(0), SHEET.ringRadii[i] * scale, 0, 7);
    g.fill();
  }
  g.fillStyle = '#c2354b';
  g.fillRect(mapX(SHEET.hogX) - 1, inner.y, 2, inner.height);
  g.fillRect(mapX(SHEET.nearHogX) - 1, inner.y, 2, inner.height);
  for (const stone of match.stones) {
    if (stone.out) continue;
    g.fillStyle = TEAMS[stone.team].dark;
    g.beginPath();
    g.arc(mapX(stone.x), mapY(stone.y), STONE_RADIUS * scale * 2.4, 0, 7);
    g.fill();
    g.fillStyle = TEAMS[stone.team].color;
    g.beginPath();
    g.arc(mapX(stone.x), mapY(stone.y), STONE_RADIUS * scale * 1.6, 0, 7);
    g.fill();
  }
  g.strokeStyle = 'rgba(20,30,40,0.7)';
  g.lineWidth = 1.5;
  const half = VIEW.width / VIEW.scale / 2;
  const from = Math.max(inner.x, mapX(camera.x - half));
  const to = Math.min(inner.x + inner.width, mapX(camera.x + half));
  g.strokeRect(from, inner.y + 1, to - from, inner.height - 2);
  text(g, 'STONES TO COME', MAP.x + 12, MAP.y + 16, 13, '#d9b98d');
  for (const team of [0, 1]) {
    const left = Object.values(match.racks[team]).reduce((sum, n) => sum + n, 0);
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i < left ? TEAMS[team].color : 'rgba(0,0,0,0.4)';
      g.beginPath();
      g.arc(MAP.x + 142 + i * 14 + team * 118, MAP.y + 16, 5, 0, 7);
      g.fill();
    }
  }
  const counting = countingStones(match.stones);
  const lying = counting.length === 0 ? 'No stone in the house' : `${TEAMS[counting[0].team].name} lie ${counting.length}`;
  text(g, lying, MAP.x + 12, MAP.y + 89, 17, counting.length ? TEAMS[counting[0].team].color : '#ecd7b4');
  const last = match.phase === 'endOver' ? match.endHammer : match.hammer;
  hammerIcon(g, MAP.x + MAP.width - 156, MAP.y + 88, 16);
  text(g, `${TEAMS[last].name} hammer`, MAP.x + MAP.width - 12, MAP.y + 89, 14, '#ecd7b4', 'right');
}

function plaque(g, x, y, width, title, value, color, align) {
  plank(g, x, y, width, 74);
  const at = align === 'left' ? x + 16 : x + width - 16;
  text(g, title, at, y + 19, 14, '#d9b98d', align);
  text(g, value, at, y + 48, 31, color, align, 800);
}

export function drawHud(g, match, camera) {
  const extra = match.endNumber > match.options.ends;
  const over = match.phase === 'endOver' || match.phase === 'matchOver';
  const end = over ? match.endScores.length : match.endNumber;
  plaque(g, 16, 14, 214, extra && !over ? 'EXTRA END' : 'END', `${end} of ${Math.max(match.options.ends, end)}`, '#fff3d6', 'left');
  const thrown = Math.min(8, Math.floor(match.thrown / 2) + 1);
  plaque(g, VIEW.width - 246, 14, 230, `${TEAMS[match.team].name.toUpperCase()} THROWING`, `Stone ${thrown} of 8`, TEAMS[match.team].color, 'right');
  drawRack(g, match);
  if (match.phase === 'slide' || match.phase === 'settle') drawStamina(g, match);
  else drawMeter(g, match);
  drawMap(g, match, camera);
}
