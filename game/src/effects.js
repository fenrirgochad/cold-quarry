// Short-lived things on the ice: frost off the brooms, chips from a hit, rings of light, callouts.
import { TEAMS, VIEW } from './config.js';
import { text } from './scoreboard.js';

export function createEffects() {
  const flecks = [];
  const waves = [];
  let callout = null;

  return {
    frost(x, y, side) {
      for (let i = 0; i < 3; i++) {
        flecks.push({
          x: x + (Math.random() - 0.3) * 0.2, y: y + side * 0.1 + (Math.random() - 0.5) * 0.5,
          vx: 0.6 + Math.random() * 1.2, vy: (Math.random() - 0.5) * 1.8, age: 0, life: 0.5, size: 1.4 + Math.random() * 2.2, color: '255,255,255',
        });
      }
    },
    impact(x, y, force, team) {
      waves.push({ x, y, age: 0, force: Math.min(1, force / 2.5) });
      for (let i = 0; i < 8 + force * 9; i++) {
        const angle = Math.random() * 6.28;
        const speed = Math.random() * (1 + force * 1.5);
        flecks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, age: 0, life: 0.7, size: 1 + Math.random() * 3, color: i % 3 ? '255,255,255' : TEAMS[team].glow });
      }
    },
    say(words, color = '#fff6df', detail = '', length = 1.8) {
      callout = { words, color, detail, age: 0, length };
    },
    clear() {
      flecks.length = waves.length = 0;
      callout = null;
    },
    update(dt) {
      for (let i = flecks.length - 1; i >= 0; i--) {
        const fleck = flecks[i];
        fleck.age += dt;
        fleck.x += fleck.vx * dt;
        fleck.y += fleck.vy * dt;
        fleck.vx *= 1 - 3 * dt;
        fleck.vy *= 1 - 3 * dt;
        if (fleck.age > fleck.life) flecks.splice(i, 1);
      }
      for (let i = waves.length - 1; i >= 0; i--) {
        waves[i].age += dt;
        if (waves[i].age > 0.5) waves.splice(i, 1);
      }
      if (callout && (callout.age += dt) > callout.length) callout = null;
    },
    draw(g, camera) {
      for (const fleck of flecks) {
        const spot = camera.toScreen(fleck.x, fleck.y);
        g.fillStyle = `rgba(${fleck.color},${1 - fleck.age / fleck.life})`;
        g.beginPath();
        g.arc(spot.x, spot.y, fleck.size, 0, 7);
        g.fill();
      }
      for (const wave of waves) {
        const spot = camera.toScreen(wave.x, wave.y);
        const share = wave.age / 0.5;
        g.strokeStyle = `rgba(255,250,225,${(1 - share) * 0.9})`;
        g.lineWidth = 6 * (1 - share) + 1;
        g.beginPath();
        g.arc(spot.x, spot.y, 16 + share * 90 * (0.4 + wave.force), 0, 7);
        g.stroke();
      }
    },
    drawCallout(g) {
      if (!callout) return;
      const fade = Math.min(1, callout.age * 7, (callout.length - callout.age) * 4);
      g.save();
      g.globalAlpha = Math.max(0, fade);
      g.font = '800 30px "Bahnschrift","DIN Alternate","Trebuchet MS",sans-serif';
      const width = Math.max(g.measureText(callout.words).width, callout.detail.length * 8.4) + 56;
      const height = callout.detail ? 68 : 48;
      const x = (VIEW.width - width) / 2;
      g.fillStyle = 'rgba(17,24,31,0.86)';
      g.fillRect(x, 112, width, height);
      g.fillStyle = callout.color;
      g.fillRect(x, 112, 6, height);
      text(g, callout.words, VIEW.width / 2, 137, 30, callout.color, 'center', 800);
      if (callout.detail) text(g, callout.detail, VIEW.width / 2, 164, 16, '#dfe9ef', 'center', 600);
      g.restore();
    },
  };
}
