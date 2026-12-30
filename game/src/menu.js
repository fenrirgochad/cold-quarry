// Title, help, pause and results: every screen that is not the ice itself.
import { TEAMS, VIEW } from './config.js';
import { ROCKS, ROCK_ORDER } from './rocks.js';
import { drawStoneAt } from './draw-stones.js';
import { plank, text } from './scoreboard.js';

const OPTIONS = [
  { key: 'players', label: 'Match', values: [[1, 'You against the quarry'], [2, 'Two players, one mouse']] },
  { key: 'skill', label: 'Rival skip', values: [['novice', 'Junior'], ['club', 'Club'], ['champion', 'Master']] },
  { key: 'ends', label: 'Length', values: [[2, '2 ends'], [4, '4 ends'], [6, '6 ends'], [8, '8 ends']] },
  { key: 'rules', label: 'Stones', values: [['quarry', 'Quarry rack: four rocks'], ['club', 'Club rack: all granite']] },
];

const HELP = [
  ['Aim', 'Move the mouse up and down, or use the up and down arrows, to place the broom.'],
  ['Weight', 'Scroll, or W and S, to call the weight. The ghost stone shows where it would stop.'],
  ['Curl', 'Right-click, or Q and E, to choose which way the stone bends.'],
  ['Rock', '1 to 4, or click the rack. Basalt hits hard, slate bends most, soapstone sticks.'],
  ['Throw', 'Hold the mouse or Space. Let go when the white bar meets the marker you called.'],
  ['Sweep', 'Hold again while it slides. Brush above or below the stone to bend it that way.'],
  ['The ice', 'Swept lanes stay polished: later stones run farther and straighter along them.'],
  ['Score', 'Only the side nearest the button scores, one for each stone closer than the rival best.'],
];

export function createMenu(settings) {
  let cursor = 0;
  let buttons = [];

  const button = (g, id, label, x, y, width, height, focused, input) => {
    const hover = input.x > x && input.x < x + width && input.y > y && input.y < y + height;
    buttons.push({ id, x, y, width, height });
    g.fillStyle = hover || focused ? '#ffb224' : 'rgba(20,28,36,0.88)';
    g.fillRect(x, y, width, height);
    g.strokeStyle = '#ffb224';
    g.lineWidth = 2;
    g.strokeRect(x, y, width, height);
    text(g, label, x + width / 2, y + height / 2 + 1, 22, hover || focused ? '#1a1009' : '#ffe9bf', 'center');
  };
  const veil = (g, strength) => {
    g.fillStyle = `rgba(9,15,22,${strength})`;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
  };
  const cycle = (option, step) => {
    const at = option.values.findIndex(([value]) => value === settings[option.key]);
    settings[option.key] = option.values[(at + step + option.values.length) % option.values.length][0];
  };

  return {
    // Returns the id of a button pressed this frame, by mouse or by key.
    read(input, screen) {
      for (const click of input.clicks) {
        const hit = buttons.find((b) => click.x > b.x && click.x < b.x + b.width && click.y > b.y && click.y < b.y + b.height);
        if (!hit) continue;
        if (hit.id.startsWith('set:')) {
          cycle(OPTIONS[Number(hit.id.slice(4))], 1);
          return 'changed';
        }
        return hit.id;
      }
      for (const press of input.presses) {
        if (screen === 'title') {
          if (press === 'ArrowDown') cursor = (cursor + 1) % OPTIONS.length;
          if (press === 'ArrowUp') cursor = (cursor + OPTIONS.length - 1) % OPTIONS.length;
          if (press === 'ArrowRight' || press === 'ArrowLeft') {
            cycle(OPTIONS[cursor], press === 'ArrowRight' ? 1 : -1);
            return 'changed';
          }
          if (press === 'KeyH') return 'help';
        }
        if (press === 'Enter' || press === 'Space') return { title: 'play', help: 'back', pause: 'resume', endOver: 'next', matchOver: 'title' }[screen];
        if (press === 'Escape') return { help: 'back', pause: 'resume' }[screen] ?? null;
      }
      return null;
    },

    drawTitle(g, input, clock) {
      buttons = [];
      veil(g, 0.5);
      text(g, 'COLD QUARRY', 92, 178, 88, '#f4fafd', 'left', 800);
      g.fillStyle = '#ffb224';
      g.fillRect(96, 222, 560, 6);
      text(g, 'Curling on ice that remembers', 96, 256, 30, '#ffdf9e', 'left', 600);
      OPTIONS.forEach((option, i) => {
        const y = 312 + i * 62;
        const label = option.values.find(([value]) => value === settings[option.key])[1];
        const idle = option.key === 'skill' && settings.players === 2;
        g.globalAlpha = idle ? 0.35 : 1;
        text(g, option.label, 96, y + 24, 21, '#b9cbd8');
        g.fillStyle = 'rgba(20,28,36,0.88)';
        g.fillRect(238, y, 418, 48);
        g.strokeStyle = cursor === i ? '#ffb224' : 'rgba(255,255,255,0.25)';
        g.lineWidth = 2;
        g.strokeRect(238, y, 418, 48);
        text(g, label, 447, y + 25, 22, '#fff6df', 'center');
        text(g, '‹', 256, y + 23, 28, '#ffb224', 'center');
        text(g, '›', 638, y + 23, 28, '#ffb224', 'center');
        buttons.push({ id: `set:${i}`, x: 238, y, width: 418, height: 48 });
        g.globalAlpha = 1;
      });
      button(g, 'play', 'Step onto the ice', 238, 578, 248, 56, true, input);
      button(g, 'help', 'How to play', 500, 578, 156, 56, false, input);
      g.fillStyle = 'rgba(13,20,28,0.62)';
      g.fillRect(742, 282, 474, 352);
      ROCK_ORDER.forEach((rock, i) => {
        const y = 330 + i * 86;
        drawStoneAt(g, rock, i % 2, 806, y, clock * 0.6 + i, 2);
        text(g, ROCKS[rock].name, 866, y - 12, 25, '#fff6df');
        text(g, ROCKS[rock].note, 866, y + 16, 17, '#c7d8e3', 'left', 500);
      });
    },

    drawHelp(g, input) {
      buttons = [];
      veil(g, 0.76);
      text(g, 'How to play', 170, 104, 54, '#f4fafd', 'left', 800);
      HELP.forEach(([title, body], i) => {
        const y = 182 + i * 58;
        text(g, title, 172, y, 25, '#ffb224');
        text(g, body, 300, y, 20, '#e6f0f5', 'left', 500);
      });
      text(g, 'F hurries a slide · M mutes · Esc pauses', 172, 668, 18, '#b9cbd8', 'left', 500);
      button(g, 'back', 'Back', 960, 640, 150, 54, true, input);
    },

    drawPause(g, input) {
      buttons = [];
      veil(g, 0.66);
      text(g, 'Paused', VIEW.width / 2, 260, 64, '#f4fafd', 'center', 800);
      button(g, 'resume', 'Back to the ice', 500, 330, 280, 56, true, input);
      button(g, 'help', 'How to play', 500, 400, 280, 56, false, input);
      button(g, 'title', 'Leave the match', 500, 470, 280, 56, false, input);
    },

    drawEndCard(g, input, match) {
      buttons = [];
      const { team, points } = match.endResult;
      const stolen = team !== null && team !== match.endHammer;
      const headline = team === null ? 'Blank end' : `${TEAMS[team].name} ${stolen ? 'steal' : 'score'} ${points}`;
      const detail = team === null ? `${TEAMS[match.hammer].name} keep the hammer` : match.over ? 'That settles the match' : `${TEAMS[match.hammer].name} take the hammer`;
      plank(g, 34, 532, 360, 138);
      text(g, headline, 56, 566, 30, team === null ? '#fff3d6' : TEAMS[team].color, 'left', 800);
      text(g, detail, 56, 598, 18, '#ecd7b4', 'left', 600);
      button(g, 'next', match.over ? 'Shake hands' : 'Next end', 56, 616, 180, 42, true, input);
    },

    drawResults(g, input, match) {
      buttons = [];
      veil(g, 0.7);
      const winner = match.totals[0] > match.totals[1] ? 0 : 1;
      text(g, `${TEAMS[winner].name} win`, VIEW.width / 2, 262, 84, TEAMS[winner].color, 'center', 800);
      text(g, `${match.totals[winner]} to ${match.totals[1 - winner]}`, VIEW.width / 2, 344, 44, '#f4fafd', 'center');
      const steals = match.steals;
      text(g, `Ends stolen: ${TEAMS[0].name} ${steals[0]}, ${TEAMS[1].name} ${steals[1]}`, VIEW.width / 2, 398, 21, '#c7d8e3', 'center', 500);
      button(g, 'again', 'Play again', 440, 450, 190, 56, true, input);
      button(g, 'title', 'Title', 650, 450, 190, 56, false, input);
    },
  };
}
