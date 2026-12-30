// Paints the sheet once (pebble, rings, lines) and keeps a second layer for what play leaves on it:
// polished lanes, broom strokes and the thin tracks of running stones.
import { SHEET, VIEW } from './config.js';
import { createRandom } from './random.js';

const S = VIEW.scale;
const WIDTH = Math.ceil(SHEET.length * S);
const HEIGHT = Math.ceil(SHEET.halfWidth * 2 * S);
const px = (x) => x * S;
const py = (y) => (y + SHEET.halfWidth) * S;

function layer(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function pebbleTile(random) {
  const tile = layer(320, 320);
  const g = tile.getContext('2d');
  for (let i = 0; i < 2600; i++) {
    const x = random.range(0, 320);
    const y = random.range(0, 320);
    const size = random.range(0.5, 1.5);
    g.fillStyle = `rgba(70,120,155,${random.range(0.05, 0.17)})`;
    g.beginPath();
    g.arc(x + 0.7, y + 0.8, size, 0, 7);
    g.fill();
    g.fillStyle = `rgba(255,255,255,${random.range(0.25, 0.75)})`;
    g.beginPath();
    g.arc(x, y, size * 0.75, 0, 7);
    g.fill();
  }
  return tile;
}

function paintHouse(g, teeX) {
  const cx = px(teeX);
  const cy = py(0);
  const colors = ['#1d6a96', '#eef6f9', '#c2354b', '#fbfdfe'];
  SHEET.ringRadii.forEach((radius, i) => {
    g.fillStyle = colors[i];
    g.beginPath();
    g.arc(cx, cy, radius * S, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = 'rgba(12,45,68,0.45)';
    g.stroke();
  });
}

function paintLines(g) {
  g.strokeStyle = 'rgba(22,62,88,0.75)';
  g.lineWidth = 2;
  const across = (x, width, color) => {
    g.lineWidth = width;
    g.strokeStyle = color;
    g.beginPath();
    g.moveTo(px(x), 0);
    g.lineTo(px(x), HEIGHT);
    g.stroke();
  };
  across(SHEET.teeX, 2.5, 'rgba(18,52,76,0.8)');
  across(SHEET.backX, 2.5, 'rgba(18,52,76,0.8)');
  across(SHEET.releaseX, 2.5, 'rgba(18,52,76,0.8)');
  across(SHEET.releaseX - 1.83, 2.5, 'rgba(18,52,76,0.8)');
  across(SHEET.hogX, 11, '#c2354b');
  across(SHEET.nearHogX, 11, '#c2354b');
  g.lineWidth = 2.5;
  g.strokeStyle = 'rgba(18,52,76,0.75)';
  g.beginPath();
  g.moveTo(px(SHEET.hackX), py(0));
  g.lineTo(px(SHEET.length), py(0));
  g.stroke();
}

// Hairline cracks frozen deep under the surface: this rink is a flooded quarry, after all.
function paintDepths(g, random) {
  for (let i = 0; i < 46; i++) {
    let x = random.range(0, WIDTH);
    let y = random.range(0, HEIGHT);
    let heading = random.range(0, 6.28);
    g.strokeStyle = `rgba(110,165,195,${random.range(0.1, 0.3)})`;
    g.lineWidth = random.range(0.6, 1.8);
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 12; k++) {
      heading += random.bell(0.35);
      x += Math.cos(heading) * 17;
      y += Math.sin(heading) * 17;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  for (let i = 0; i < 260; i++) {
    g.strokeStyle = `rgba(255,255,255,${random.range(0.15, 0.4)})`;
    g.lineWidth = 1;
    g.beginPath();
    g.arc(random.range(0, WIDTH), random.range(0, HEIGHT), random.range(1.5, 6), 0, 7);
    g.stroke();
  }
}

export function createIceView() {
  const random = createRandom(41);
  const sheet = layer(WIDTH, HEIGHT);
  const g = sheet.getContext('2d');
  const wash = g.createLinearGradient(0, 0, 0, HEIGHT);
  wash.addColorStop(0, '#b9d9e6');
  wash.addColorStop(0.5, '#dceef5');
  wash.addColorStop(1, '#aed2e2');
  g.fillStyle = wash;
  g.fillRect(0, 0, WIDTH, HEIGHT);
  for (let i = 0; i < 90; i++) {
    const x = random.range(0, WIDTH);
    const y = random.range(0, HEIGHT);
    const size = random.range(60, 240);
    const cloud = g.createRadialGradient(x, y, 0, x, y, size);
    const tint = random.next() < 0.5 ? '255,255,255' : '96,160,192';
    cloud.addColorStop(0, `rgba(${tint},0.2)`);
    cloud.addColorStop(1, `rgba(${tint},0)`);
    g.fillStyle = cloud;
    g.fillRect(x - size, y - size, size * 2, size * 2);
  }
  paintDepths(g, random);
  g.globalAlpha = 0.9;
  paintHouse(g, SHEET.teeX);
  paintHouse(g, SHEET.releaseX);
  g.globalAlpha = 1;
  paintLines(g);
  g.fillStyle = g.createPattern(pebbleTile(random), 'repeat');
  g.fillRect(0, 0, WIDTH, HEIGHT);
  g.fillStyle = '#20262c';
  g.fillRect(px(SHEET.hackX) - 12, py(-0.28), 18, 0.18 * S);
  g.fillRect(px(SHEET.hackX) - 12, py(0.1), 18, 0.18 * S);

  const marks = layer(WIDTH, HEIGHT);
  const m = marks.getContext('2d');
  const lastTrack = new Map();
  let strokePhase = 0;

  return {
    clearMarks() {
      m.clearRect(0, 0, WIDTH, HEIGHT);
      lastTrack.clear();
    },
    fadeMarks(keep) {
      m.save();
      m.globalCompositeOperation = 'destination-in';
      m.fillStyle = `rgba(0,0,0,${keep})`;
      m.fillRect(0, 0, WIDTH, HEIGHT);
      m.restore();
    },
    // A wet, polished band with the zigzag of the brush pads scrubbed across it.
    brush(x, y, side, heading) {
      strokePhase++;
      const angle = Math.atan2(heading.vy, heading.vx);
      const reach = strokePhase % 2 === 0 ? 1 : -1;
      m.save();
      m.translate(px(x), py(y + side * 0.12));
      m.rotate(angle);
      const sheen = m.createLinearGradient(0, -27, 0, 27);
      sheen.addColorStop(0, 'rgba(18,116,164,0)');
      sheen.addColorStop(0.25, 'rgba(18,116,164,0.2)');
      sheen.addColorStop(0.75, 'rgba(18,116,164,0.2)');
      sheen.addColorStop(1, 'rgba(18,116,164,0)');
      m.fillStyle = sheen;
      m.fillRect(-9, -27, 20, 54);
      m.lineCap = 'round';
      m.lineWidth = 4;
      m.strokeStyle = 'rgba(255,255,255,0.62)';
      m.beginPath();
      m.moveTo(-6, -21 * reach);
      m.lineTo(5, 21 * reach);
      m.stroke();
      m.restore();
    },
    track(stone) {
      const last = lastTrack.get(stone.id);
      lastTrack.set(stone.id, { x: stone.x, y: stone.y });
      if (!last || Math.hypot(last.x - stone.x, last.y - stone.y) > 1.5) return;
      m.lineCap = 'butt';
      m.lineWidth = 13;
      m.strokeStyle = 'rgba(255,255,255,0.13)';
      m.beginPath();
      m.moveTo(px(last.x), py(last.y));
      m.lineTo(px(stone.x), py(stone.y));
      m.stroke();
    },
    draw(target, camera) {
      const corner = camera.toScreen(0, -SHEET.halfWidth);
      const sx = Math.max(0, -corner.x);
      const width = Math.min(WIDTH - sx, VIEW.width + 20);
      target.drawImage(sheet, sx, 0, width, HEIGHT, corner.x + sx, corner.y, width, HEIGHT);
      target.drawImage(marks, sx, 0, width, HEIGHT, corner.x + sx, corner.y, width, HEIGHT);
    },
  };
}
