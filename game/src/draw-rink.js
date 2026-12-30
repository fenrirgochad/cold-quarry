// Everything beyond the ice: snowbanks, cut rock ledges, pines, lanterns, onlookers and falling snow.
import { SHEET, VIEW } from './config.js';
import { createRandom } from './random.js';

const S = VIEW.scale;
const WIDTH = Math.ceil((SHEET.length + 8) * S);
const LEFT = 4 * S;
const TOP = VIEW.sheetY - SHEET.halfWidth * S;
const BOTTOM = VIEW.sheetY + SHEET.halfWidth * S;

function paintLedges(g, random, from, to) {
  const depth = Math.abs(to - from);
  const toward = Math.sign(to - from);
  const shades = ['#46535f', '#36424d', '#28323c', '#1c242c'];
  shades.forEach((shade, i) => {
    const start = from + toward * depth * (0.2 + i * 0.22);
    g.fillStyle = shade;
    g.beginPath();
    g.moveTo(0, to);
    g.lineTo(0, start);
    for (let x = 0; x <= WIDTH; x += random.range(26, 80)) {
      const jag = random.range(-7, 7);
      g.lineTo(x, start + jag);
      g.lineTo(x + random.range(8, 24), start + jag + random.range(-3, 3));
    }
    g.lineTo(WIDTH, to);
    g.fill();
    g.strokeStyle = 'rgba(226,240,248,0.5)';
    g.lineWidth = 3.5 - i * 0.6;
    g.stroke();
  });
  for (let i = 0; i < 420; i++) {
    const x = random.range(0, WIDTH);
    const y = from + toward * random.range(depth * 0.25, depth);
    g.strokeStyle = `rgba(${random.next() < 0.5 ? '10,14,18' : '150,170,185'},${random.range(0.12, 0.3)})`;
    g.lineWidth = random.range(1, 2);
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + random.range(-9, 9), y + random.range(8, 26));
    g.stroke();
  }
}

function paintSnowbank(g, random, edge, away) {
  for (const [offset, color] of [[0, '#8fb0c3'], [9, '#cfe2ec'], [15, '#f4fafd']]) {
    g.fillStyle = color;
    for (let x = -20; x < WIDTH + 40; x += 30) {
      g.beginPath();
      g.ellipse(x + random.range(-8, 8), edge + away * (10 + offset * 0.7), random.range(24, 36), 15 - offset * 0.35, 0, 0, 7);
      g.fill();
    }
  }
  g.fillStyle = '#5b3a22';
  g.fillRect(0, away < 0 ? edge - 8 : edge, WIDTH, 8);
  g.fillStyle = '#8d5f38';
  g.fillRect(0, away < 0 ? edge - 8 : edge + 5, WIDTH, 3);
  g.fillStyle = 'rgba(0,0,0,0.35)';
  for (let x = 0; x < WIDTH; x += 208) g.fillRect(x, away < 0 ? edge - 8 : edge, 3, 8);
}

function pine(g, random, x, y, size) {
  g.fillStyle = 'rgba(0,0,0,0.3)';
  g.beginPath();
  g.arc(x + 6, y + 8, size, 0, 7);
  g.fill();
  for (const [share, color] of [[1, '#12302b'], [0.74, '#1d4a40'], [0.46, '#2f6b59'], [0.2, '#dcebf0']]) {
    g.fillStyle = color;
    g.beginPath();
    const points = 11;
    for (let i = 0; i < points * 2; i++) {
      const reach = size * share * (i % 2 === 0 ? 1 : 0.66) * random.range(0.92, 1.06);
      const angle = (i / (points * 2)) * Math.PI * 2;
      g.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
    }
    g.fill();
  }
}

function onlooker(g, random, x, y) {
  const coats = ['#a8473c', '#3e6f8e', '#77804a', '#94713e', '#6a5580', '#b8b0a0'];
  g.fillStyle = random.pick(coats);
  g.beginPath();
  g.ellipse(x, y, 13, 9, random.range(-0.3, 0.3), 0, 7);
  g.fill();
  g.fillStyle = random.pick(['#e8d6bd', '#2b2f35', '#c44f45', '#ece7da']);
  g.beginPath();
  g.arc(x, y - 1, 6, 0, 7);
  g.fill();
}

export function createRinkView() {
  const random = createRandom(77);
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = VIEW.height;
  const g = canvas.getContext('2d');
  g.fillStyle = '#141b22';
  g.fillRect(0, 0, WIDTH, VIEW.height);
  paintLedges(g, random, TOP, 0);
  paintLedges(g, random, BOTTOM, VIEW.height);
  const lanterns = [];
  for (let x = 90; x < WIDTH; x += 312) {
    lanterns.push({ x, y: TOP - 30 }, { x: x + 156, y: BOTTOM + 30 });
  }
  for (let x = 30; x < WIDTH; x += random.range(70, 150)) pine(g, random, x, random.range(16, 66), random.range(26, 44));
  for (let x = 60; x < WIDTH; x += random.range(80, 170)) pine(g, random, x, random.range(735, 785), random.range(26, 42));
  for (let x = 20; x < WIDTH; x += random.range(26, 62)) {
    if (random.next() < 0.62) onlooker(g, random, x, TOP - random.range(38, 52));
  }
  paintSnowbank(g, random, TOP, -1);
  paintSnowbank(g, random, BOTTOM, 1);

  // Behind the backboard the quarry wall closes the sheet.
  const wallX = LEFT + SHEET.length * S;
  g.fillStyle = '#26303a';
  g.fillRect(wallX, TOP, WIDTH - wallX, BOTTOM - TOP);
  g.fillRect(0, TOP, LEFT, BOTTOM - TOP);
  g.fillStyle = '#5b3a22';
  g.fillRect(wallX, TOP, 9, BOTTOM - TOP);

  const flakes = Array.from({ length: 90 }, () => ({
    x: random.range(0, VIEW.width), y: random.range(0, VIEW.height), size: random.range(0.8, 2.6), drift: random.range(8, 26),
  }));

  return {
    drawGround(target, camera) {
      const corner = camera.toScreen(0, 0);
      const shift = corner.x - LEFT;
      target.drawImage(canvas, -shift, 0, VIEW.width, VIEW.height, 0, camera.offsetY, VIEW.width, VIEW.height);
    },
    // Warm lantern light pooled on the ice, and dusk gathering at the edges.
    drawLight(target, camera, clock) {
      const shift = camera.toScreen(0, 0).x - LEFT;
      target.save();
      target.globalCompositeOperation = 'multiply';
      const dusk = target.createRadialGradient(690, VIEW.sheetY, 260, 690, VIEW.sheetY, 860);
      dusk.addColorStop(0, '#ffffff');
      dusk.addColorStop(1, '#5a7599');
      target.fillStyle = dusk;
      target.fillRect(0, 0, VIEW.width, VIEW.height);
      target.globalCompositeOperation = 'lighter';
      for (const lantern of lanterns) {
        const x = lantern.x + shift;
        if (x < -260 || x > VIEW.width + 260) continue;
        const flicker = 0.27 + 0.03 * Math.sin(clock * 5 + lantern.x);
        const glow = target.createRadialGradient(x, lantern.y, 0, x, lantern.y, 210);
        glow.addColorStop(0, `rgba(255,176,82,${flicker + 0.25})`);
        glow.addColorStop(0.2, `rgba(255,158,64,${flicker})`);
        glow.addColorStop(1, 'rgba(255,140,50,0)');
        target.fillStyle = glow;
        target.fillRect(x - 210, lantern.y - 210, 420, 420);
      }
      target.restore();
      for (const lantern of lanterns) {
        const x = lantern.x + shift;
        if (x < -30 || x > VIEW.width + 30) continue;
        target.fillStyle = '#2a1c10';
        target.fillRect(x - 10, lantern.y - 10, 20, 20);
        target.fillStyle = '#ffe3a1';
        target.fillRect(x - 6, lantern.y - 6, 12, 12);
      }
    },
    drawSnow(target, dt) {
      target.fillStyle = 'rgba(255,255,255,0.72)';
      for (const flake of flakes) {
        flake.y += flake.drift * dt;
        flake.x += flake.drift * 0.45 * dt;
        if (flake.y > VIEW.height) flake.y = -4;
        if (flake.x > VIEW.width) flake.x = -4;
        target.beginPath();
        target.arc(flake.x, flake.y, flake.size, 0, 7);
        target.fill();
      }
    },
  };
}
