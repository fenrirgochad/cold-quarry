// The club scoreboard: a plank on chains, a hung card for every end, and a hammer on its own nail.
import { TEAMS, VIEW } from './config.js';

export const FONT = '"Bahnschrift","DIN Alternate","Trebuchet MS",sans-serif';

export function plank(g, x, y, width, height) {
  g.fillStyle = 'rgba(0,0,0,0.42)';
  g.fillRect(x + 4, y + 6, width, height);
  const wood = g.createLinearGradient(0, y, 0, y + height);
  wood.addColorStop(0, '#5a3d27');
  wood.addColorStop(1, '#3a2617');
  g.fillStyle = wood;
  g.fillRect(x, y, width, height);
  g.strokeStyle = 'rgba(20,10,4,0.35)';
  g.lineWidth = 1;
  for (let line = y + 7; line < y + height; line += 9) {
    g.beginPath();
    g.moveTo(x, line);
    g.bezierCurveTo(x + width * 0.3, line + 3, x + width * 0.6, line - 3, x + width, line + 1);
    g.stroke();
  }
  g.strokeStyle = '#a9794a';
  g.lineWidth = 2;
  g.strokeRect(x + 1, y + 1, width - 2, height - 2);
}

export function hammerIcon(g, x, y, size, color = '#fff3d6') {
  g.save();
  g.translate(x, y);
  g.rotate(-0.6);
  g.scale(size / 20, size / 20);
  g.fillStyle = '#c98d4f';
  g.fillRect(-1.8, -4, 3.6, 16);
  g.fillStyle = color;
  g.fillRect(-9, -9, 18, 7.5);
  g.restore();
}

export function text(g, words, x, y, size, color, align = 'left', weight = 700) {
  g.font = `${weight} ${size}px ${FONT}`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillStyle = color;
  g.fillText(words, x, y);
}

export function drawScoreboard(g, match) {
  const columns = Math.max(match.options.ends, match.endScores.length + (match.over || match.phase === 'matchOver' ? 0 : 1));
  const cell = Math.min(40, 340 / columns);
  const nameWidth = 176;
  const totalWidth = 66;
  const width = nameWidth + columns * cell + totalWidth + 18;
  const x = (VIEW.width - width) / 2;
  const y = 10;
  g.strokeStyle = '#8b98a3';
  g.lineWidth = 3;
  for (const chain of [x + 30, x + width - 30]) {
    g.beginPath();
    g.moveTo(chain, 0);
    g.lineTo(chain, y);
    g.stroke();
  }
  plank(g, x, y, width, 92);
  text(g, 'END', x + nameWidth - 8, y + 14, 13, '#d9b98d', 'right');
  text(g, 'TOTAL', x + width - 12 - totalWidth / 2, y + 14, 13, '#d9b98d', 'center');
  const live = match.phase === 'endOver' || match.phase === 'matchOver' ? -1 : match.endScores.length;
  const hammerTeam = match.phase === 'endOver' ? match.endHammer : match.hammer;
  for (let i = 0; i < columns; i++) {
    const cx = x + nameWidth + cell * (i + 0.5);
    if (i === live) {
      g.fillStyle = 'rgba(255,224,150,0.24)';
      g.fillRect(cx - cell / 2, y + 4, cell, 84);
    }
    text(g, i < match.options.ends ? String(i + 1) : 'X', cx, y + 14, 15, i === live ? '#ffe7ac' : '#d9b98d', 'center');
  }
  TEAMS.forEach((team, t) => {
    const cy = y + 40 + t * 33;
    g.fillStyle = 'rgba(16,9,4,0.4)';
    g.fillRect(x + 8, cy - 14, width - 16, 29);
    g.fillStyle = team.color;
    g.fillRect(x + 8, cy - 14, 6, 29);
    text(g, team.name, x + 22, cy + 1, 20, team.color);
    if (hammerTeam === t) hammerIcon(g, x + nameWidth - 22, cy, 21);
    for (let i = 0; i < columns; i++) {
      const cx = x + nameWidth + cell * (i + 0.5);
      const scored = match.endScores[i];
      if (!scored) {
        g.fillStyle = '#1d120a';
        g.beginPath();
        g.arc(cx, cy - 4, 2.4, 0, 7);
        g.fill();
        continue;
      }
      const points = scored[t];
      g.fillStyle = points > 0 ? '#fbf3df' : 'rgba(251,243,223,0.3)';
      g.fillRect(cx - cell * 0.38, cy - 12, cell * 0.76, 25);
      text(g, String(points), cx, cy + 1.5, 19, points > 0 ? team.dark : '#2a1c10', 'center');
    }
    g.fillStyle = team.color;
    g.fillRect(x + width - 12 - totalWidth, cy - 13, totalWidth, 27);
    text(g, String(match.totals[t]), x + width - 12 - totalWidth / 2, cy + 2, 25, '#1a1009', 'center', 800);
  });
}
