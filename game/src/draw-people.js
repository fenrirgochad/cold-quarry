// The rink's people from above: two sweepers working ahead of the stone, and the skip on the tee.
import { TEAMS } from './config.js';

function person(g, x, y, facing, team, lean = 0) {
  const { color, dark } = TEAMS[team];
  g.save();
  g.translate(x, y);
  g.fillStyle = 'rgba(9,34,52,0.28)';
  g.beginPath();
  g.ellipse(6, 8, 27, 20, 0, 0, 7);
  g.fill();
  g.rotate(facing);
  g.fillStyle = '#1b2229';
  g.beginPath();
  g.ellipse(-9 - lean, -8, 10, 5.5, 0.15, 0, 7);
  g.ellipse(-9 + lean, 8, 10, 5.5, -0.15, 0, 7);
  g.fill();
  g.fillStyle = dark;
  g.beginPath();
  g.ellipse(0, 0, 13, 23, 0, 0, 7);
  g.fill();
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(-1, 0, 10, 20, 0, 0, 7);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,0.8)';
  g.fillRect(-10, -2, 18, 4);
  // A knitted hat with a bobble.
  g.fillStyle = dark;
  g.beginPath();
  g.arc(4, 0, 10.5, 0, 7);
  g.fill();
  g.fillStyle = color;
  g.beginPath();
  g.arc(4, 0, 7.5, 0, 7);
  g.fill();
  g.fillStyle = '#fff8e8';
  g.beginPath();
  g.arc(4, 0, 3.6, 0, 7);
  g.fill();
  g.restore();
}

function broom(g, fromX, fromY, headX, headY, headAngle, team) {
  g.lineCap = 'round';
  g.strokeStyle = 'rgba(9,34,52,0.25)';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(fromX + 4, fromY + 6);
  g.lineTo(headX + 3, headY + 4);
  g.stroke();
  g.strokeStyle = '#2a2f35';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(fromX, fromY);
  g.lineTo(headX, headY);
  g.stroke();
  g.strokeStyle = '#e8d3a6';
  g.lineWidth = 2.6;
  g.stroke();
  g.save();
  g.translate(headX, headY);
  g.rotate(headAngle);
  g.fillStyle = '#1c2228';
  g.fillRect(-7, -14, 14, 28);
  g.fillStyle = TEAMS[team].color;
  g.fillRect(-4, -12, 8, 24);
  g.restore();
}

export function drawSweepers(g, stone, camera, sweep, clock) {
  const heading = Math.atan2(stone.vy, stone.vx || 1);
  const beat = sweep ? Math.sin(clock * 26) : 0;
  const lean = sweep ? Math.sin(clock * 13) * 5 : Math.sin(clock * 7) * 6;
  const side = sweep ? sweep.side : 0;
  for (const [ahead, flank, timing] of [[0.98, -1, 1], [0.5, 1, -1]]) {
    const body = camera.toScreen(stone.x + ahead + 0.3, stone.y + flank * 0.66);
    const lift = sweep ? 0 : flank * 0.2;
    const head = camera.toScreen(stone.x + ahead - 0.12, stone.y + side * 0.12 + lift + beat * timing * 0.12);
    broom(g, body.x - 4, body.y - flank * 8, head.x, head.y, heading, stone.team);
    person(g, body.x, body.y, heading - flank * 0.75, stone.team, lean);
  }
}

export function drawSkip(g, camera, x, y, team) {
  const spot = camera.toScreen(x, y);
  const body = { x: spot.x + 58, y: spot.y + 20 };
  broom(g, body.x - 8, body.y - 4, spot.x, spot.y, 0, team);
  person(g, body.x, body.y, Math.PI + 0.3, team);
}

export function drawThrower(g, camera, stone, team) {
  const spot = camera.toScreen(stone.x - 0.42, stone.y + 0.05);
  g.save();
  g.translate(spot.x, spot.y);
  g.fillStyle = '#1b2229';
  g.beginPath();
  g.ellipse(-58, 6, 38, 7, 0.06, 0, 7);
  g.fill();
  g.restore();
  person(g, spot.x - 14, spot.y, 0, team);
  g.strokeStyle = TEAMS[team].color;
  g.lineWidth = 7;
  g.lineCap = 'round';
  const hand = camera.toScreen(stone.x - 0.05, stone.y);
  g.beginPath();
  g.moveTo(spot.x - 6, spot.y + 8);
  g.lineTo(hand.x, hand.y);
  g.stroke();
}
