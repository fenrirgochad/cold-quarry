// The skip's picture of the shot: where this broom, weight and handle would take the stone.
import { SHEET, TEAMS } from './config.js';
import { createStone, launch, rehearse } from './physics.js';
import { drawStoneAt } from './draw-stones.js';
import { speedForWeight } from './weights.js';

export function createAimLine() {
  let key = '';
  let forecast = null;

  return {
    refresh(match) {
      const { broomY, weight, turn, rock } = match.aim;
      const now = [broomY.toFixed(3), weight.toFixed(3), turn, rock, match.team, match.thrown, match.endNumber].join();
      if (now === key) return;
      key = now;
      const stone = createStone(match.team, rock);
      launch(stone, speedForWeight(weight), broomY, turn);
      forecast = rehearse(match.stones, match.ice, stone, { path: true });
      forecast.moved = forecast.board.filter((after) => {
        const before = match.stones.find((candidate) => candidate.id === after.id);
        return before && !after.out && Math.hypot(before.x - after.x, before.y - after.y) > 0.1;
      });
    },
    draw(g, camera, match) {
      if (!forecast) return;
      const { path, runner, firstHit, moved } = forecast;
      g.save();
      g.lineCap = 'round';
      g.setLineDash([12, 11]);
      for (const [width, color] of [[7, 'rgba(18,40,58,0.35)'], [3.4, TEAMS[match.team].color]]) {
        g.lineWidth = width;
        g.strokeStyle = color;
        g.beginPath();
        path.forEach((point, i) => {
          const spot = camera.toScreen(point.x, point.y);
          if (i === 0) g.moveTo(spot.x, spot.y);
          else g.lineTo(spot.x, spot.y);
        });
        g.stroke();
      }
      g.setLineDash([]);
      if (firstHit) {
        const spot = camera.toScreen(firstHit.x, firstHit.y);
        g.strokeStyle = '#fff6df';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(spot.x, spot.y, 18, 0, 7);
        g.stroke();
      }
      const rest = camera.toScreen(runner.x, runner.y);
      if (!runner.out) drawStoneAt(g, runner.rock, runner.team, rest.x, rest.y, runner.angle, 1, 0.5);
      for (const stone of moved) {
        const spot = camera.toScreen(stone.x, stone.y);
        drawStoneAt(g, stone.rock, stone.team, spot.x, spot.y, stone.angle, 1, 0.32);
      }
      if (runner.exit === 'hogged') {
        const spot = camera.toScreen(SHEET.hogX, runner.y);
        g.fillStyle = '#c2354b';
        g.beginPath();
        g.arc(spot.x, spot.y, 9, 0, 7);
        g.fill();
      }
      g.restore();
    },
  };
}
