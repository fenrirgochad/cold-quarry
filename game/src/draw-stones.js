// Stones seen from above: speckled rock, a polished band, and a handle in the team's colour.
import { STONE_RADIUS, TEAMS, VIEW } from './config.js';
import { ROCKS } from './rocks.js';
import { createRandom } from './random.js';

const DETAIL = 3;
const RADIUS = STONE_RADIUS * VIEW.scale;
const SIZE = Math.ceil(RADIUS * 2 + 8);
const sprites = new Map();

function paintSprite(rockKey, team) {
  const rock = ROCKS[rockKey];
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE * DETAIL;
  const g = canvas.getContext('2d');
  g.scale(DETAIL, DETAIL);
  g.translate(SIZE / 2, SIZE / 2);
  const disc = (radius, fill) => {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(0, 0, radius, 0, Math.PI * 2);
    g.fill();
  };
  disc(RADIUS, '#12181e');
  disc(RADIUS - 1, rock.base);
  const random = createRandom(rockKey.length * 97 + 5);
  for (let i = 0; i < 260; i++) {
    const angle = random.range(0, 6.28);
    const reach = Math.sqrt(random.next()) * (RADIUS - 2);
    g.fillStyle = random.pick(rock.fleck);
    g.globalAlpha = random.range(0.35, 0.95);
    if (rockKey === 'slate') g.fillRect(Math.cos(angle) * reach, Math.sin(angle) * reach, random.range(1, 4), 0.5);
    else g.fillRect(Math.cos(angle) * reach, Math.sin(angle) * reach, random.range(0.4, 1.3), random.range(0.4, 1.3));
  }
  g.globalAlpha = 1;
  g.strokeStyle = 'rgba(255,255,255,0.35)';
  g.lineWidth = 1;
  g.beginPath();
  g.arc(0, 0, RADIUS - 3, 0, Math.PI * 2);
  g.stroke();
  disc(RADIUS * 0.66, TEAMS[team].dark);
  disc(RADIUS * 0.6, TEAMS[team].color);
  // The gooseneck handle, thick enough to read its turn from the far end of the rink.
  g.lineCap = 'round';
  g.strokeStyle = TEAMS[team].dark;
  g.lineWidth = 8.4;
  g.beginPath();
  g.moveTo(-1.5, 0);
  g.lineTo(RADIUS * 0.82, 0);
  g.stroke();
  g.strokeStyle = '#fff6e2';
  g.lineWidth = 4.8;
  g.stroke();
  disc(2.2, TEAMS[team].dark);
  return canvas;
}

export function stoneSprite(rock, team) {
  const key = `${rock}-${team}`;
  if (!sprites.has(key)) sprites.set(key, paintSprite(rock, team));
  return sprites.get(key);
}

export function drawStoneAt(g, rock, team, x, y, angle = 0, scale = 1, alpha = 1) {
  g.save();
  g.globalAlpha *= alpha;
  g.translate(x, y);
  g.scale(scale, scale);
  g.fillStyle = 'rgba(9,34,52,0.34)';
  g.beginPath();
  g.ellipse(4, 6, RADIUS * 1.04, RADIUS, 0, 0, Math.PI * 2);
  g.fill();
  g.rotate(angle);
  g.drawImage(stoneSprite(rock, team), -SIZE / 2, -SIZE / 2, SIZE, SIZE);
  g.rotate(-angle);
  // The light always falls from the same lanterns, whichever way the handle points.
  const shine = g.createRadialGradient(-RADIUS * 0.4, -RADIUS * 0.45, 0, -RADIUS * 0.4, -RADIUS * 0.45, RADIUS * 1.1);
  shine.addColorStop(0, 'rgba(255,255,255,0.42)');
  shine.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = shine;
  g.beginPath();
  g.arc(0, 0, RADIUS - 0.5, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

export function drawStone(g, stone, camera) {
  const spot = camera.toScreen(stone.x, stone.y);
  if (spot.x < -60 || spot.x > VIEW.width + 60) return;
  drawStoneAt(g, stone.rock, stone.team, spot.x, spot.y, stone.angle);
}
