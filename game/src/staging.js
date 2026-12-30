// Plays a real match forward without waiting, then stops at a chosen moment, so a screenshot shows
// the game's own state: open index.html?shot=sweep, hit, aim, end or title.
import { VIEW } from './config.js';
import { Match } from './match.js';

const MOMENTS = {
  sweep: { ends: 6, end: 3, thrown: 11, until: (m) => m.phase === 'slide' && m.stone.x > 35.2 && m.sweep !== null },
  hit: { ends: 6, end: 4, thrown: 8, until: (m) => m.phase === 'slide' && m.touched && m.ticks - m.hitTick > 22 },
  aim: { ends: 6, end: 2, thrown: 9, until: (m) => m.phase === 'aim' },
  end: { ends: 6, end: 4, thrown: 15, until: (m) => m.phase === 'endOver' },
};

export function stageShot(name, seed, scene, react, adopt) {
  const moment = MOMENTS[name];
  if (!moment) {
    scene.camera.jump(33.4);
    return null;
  }
  const options = { players: 0, skill: 'club', ends: moment.ends, rules: 'quarry', seed };
  const queue = [];
  const match = new Match(options, (kind, detail) => queue.push([kind, detail]));
  adopt(match);
  const flush = () => {
    for (const [kind, detail] of queue.splice(0)) react(kind, detail);
  };
  flush();
  for (let i = 0; i < 400000; i++) {
    const ready = match.endNumber >= moment.end && match.thrown >= moment.thrown;
    if (ready && name === 'aim' && match.phase === 'think' && match.plan) {
      match.options = { ...options, players: 2 };
      Object.assign(match.aim, match.plan);
      match.phase = 'aim';
    }
    if ((ready || match.phase === 'endOver') && match.endScores.length >= moment.end - 1 && moment.until(match)) break;
    if (match.phase === 'endOver') match.continueMatch();
    const wasTouched = match.touched;
    match.update(1 / 60);
    if (match.touched && !wasTouched) match.hitTick = match.ticks;
    if (match.phase === 'slide') {
      for (const stone of match.stones) if (stone.moving && !stone.out) scene.ice.track(stone);
      scene.effects.update(1 / 60);
    } else if (match.phase === 'aim' || match.phase === 'think') scene.effects.clear();
    flush();
  }
  scene.camera.jump(VIEW.houseCamX);
  scene.camera.shake = 0;
  return match;
}
