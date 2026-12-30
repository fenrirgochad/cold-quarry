// Puts one frame together, back to front: quarry, ice, stones, people, light, snow, bench.
import { SHEET, VIEW } from './config.js';
import { createAimLine } from './aim-line.js';
import { createCamera } from './camera.js';
import { createEffects } from './effects.js';
import { createIceView } from './draw-ice.js';
import { createRinkView } from './draw-rink.js';
import { drawSkip, drawSweepers, drawThrower } from './draw-people.js';
import { drawStone } from './draw-stones.js';
import { drawHud } from './hud.js';
import { countingStones } from './rules.js';
import { drawScoreboard } from './scoreboard.js';

export function createScene(g) {
  const camera = createCamera();
  const effects = createEffects();
  const ice = createIceView();
  const rink = createRinkView();
  const aimLine = createAimLine();

  function markCounting(match, clock) {
    if (match.phase === 'slide') return;
    const settled = match.phase === 'endOver' || match.phase === 'matchOver';
    for (const stone of countingStones(match.stones)) {
      const spot = camera.toScreen(stone.x, stone.y);
      g.strokeStyle = settled ? '#fff3b8' : 'rgba(255,255,255,0.75)';
      g.lineWidth = settled ? 5 : 3;
      g.beginPath();
      g.arc(spot.x, spot.y, 23 + Math.sin(clock * 4) * (settled ? 3 : 1), 0, 7);
      g.stroke();
      if (!settled) continue;
      const tee = camera.toScreen(SHEET.teeX, 0);
      g.setLineDash([6, 6]);
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(tee.x, tee.y);
      g.lineTo(spot.x, spot.y);
      g.stroke();
      g.setLineDash([]);
    }
  }

  function drawPeople(match, clock) {
    const { stone } = match;
    const aiming = match.phase === 'aim' || match.phase === 'charge' || (match.phase === 'think' && match.plan);
    if (aiming) drawSkip(g, camera, SHEET.teeX, match.aim.broomY, match.team);
    if (match.phase === 'aim' || match.isDelivering()) {
      const waiting = { x: SHEET.releaseX, y: 0, rock: match.aim.rock, team: match.team, angle: 0 };
      drawThrower(g, camera, waiting, match.team);
      drawStone(g, waiting, camera);
    }
    if (match.phase !== 'slide' || !stone.moving || stone.out) return;
    if (stone.x < SHEET.nearHogX - 1) drawThrower(g, camera, stone, stone.team);
    if (stone.x > SHEET.releaseX + 2 && !match.touched) drawSweepers(g, stone, camera, match.sweep, clock);
  }

  return {
    camera,
    effects,
    ice,
    draw(match, clock, dt) {
      g.fillStyle = '#141b22';
      g.fillRect(0, 0, VIEW.width, VIEW.height);
      rink.drawGround(g, camera);
      ice.draw(g, camera);
      if (match) {
        markCounting(match, clock);
        if (match.isHuman() && (match.phase === 'aim' || match.phase === 'charge')) {
          aimLine.refresh(match);
          aimLine.draw(g, camera, match);
        }
        for (const stone of match.stones) if (!stone.out) drawStone(g, stone, camera);
        drawPeople(match, clock);
      }
      effects.draw(g, camera);
      rink.drawLight(g, camera, clock);
      rink.drawSnow(g, dt);
    },
    drawInterface(match) {
      drawScoreboard(g, match);
      drawHud(g, match, camera);
      effects.drawCallout(g);
    },
  };
}
