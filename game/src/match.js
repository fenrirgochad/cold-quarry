// One match from the first stone to the handshake: turns, ends, hammer, score and what happens next.
import { FAST_FORWARD, PHYSICS, SHEET, STONES_PER_TEAM, TEAMS, TIME_SCALE } from './config.js';
import { IceMemory } from './ice-memory.js';
import { advance, cloneStones, createStone, launch } from './physics.js';
import { breaksGuardRule, nextHammer, scoreEnd } from './rules.js';
import { firstAvailable, freshRack } from './rocks.js';
import { SKIPS, chooseSweep, disturb, planShot } from './skip-ai.js';
import { createRandom } from './random.js';
import { speedForWeight, weightForSpeed } from './weights.js';

const CHARGE_SECONDS = 2.1;
const STAMINA_SECONDS = 9;

export class Match {
  // options: { ends, rules: 'quarry' | 'club', skill, players: 1 | 2 | 0, seed }
  constructor(options, listener) {
    this.options = options;
    this.listener = listener;
    this.random = createRandom(options.seed);
    this.skill = SKIPS[options.skill];
    this.ice = new IceMemory();
    this.endScores = [];
    this.totals = [0, 0];
    this.steals = [0, 0];
    this.hammer = options.players === 1 ? 0 : this.random.next() < 0.5 ? 0 : 1;
    // Each side keeps its own call, so one skip's choice never carries over to the other.
    this.aims = [0, 1].map(() => ({ broomY: 0, weight: 0.38, turn: 1, rock: 'granite' }));
    this.startEnd();
  }

  get endNumber() {
    return this.endScores.length + 1;
  }

  get stonesLeft() {
    return STONES_PER_TEAM * 2 - this.thrown;
  }

  isHuman(team = this.team) {
    return this.options.players === 2 || (this.options.players === 1 && team === 0);
  }

  startEnd() {
    this.stones = [];
    this.racks = [freshRack(this.options.rules), freshRack(this.options.rules)];
    this.thrown = 0;
    this.endResult = null;
    if (this.endScores.length > 0) this.ice.frostOver(0.35);
    this.listener('endStart', { end: this.endNumber, hammer: this.hammer });
    this.beginTurn();
  }

  beginTurn() {
    this.team = this.thrown % 2 === 0 ? 1 - this.hammer : this.hammer;
    this.aim = this.aims[this.team];
    this.phase = this.isHuman() ? 'aim' : 'think';
    this.stamina = 1;
    this.charge = 0;
    this.stone = null;
    this.sweep = null;
    this.plan = null;
    this.clock = 0;
    this.aim.rock = firstAvailable(this.racks[this.team], this.aim.rock);
    if (this.phase === 'think') {
      this.thinking = planShot(this.situation(), this.skill, this.random);
    }
    this.listener('turn', { team: this.team, human: this.isHuman() });
  }

  // True while the thrower is in the hack with the stone, about to let it go.
  isDelivering() {
    return this.phase === 'charge' || (this.phase === 'think' && this.plan !== null && this.clock > 0.9);
  }

  situation() {
    return {
      stones: this.stones,
      ice: this.ice,
      team: this.team,
      rack: this.racks[this.team],
      hasHammer: this.team === this.hammer,
      stonesLeft: this.stonesLeft,
      thrown: this.thrown,
    };
  }

  chooseRock(rock) {
    if (this.phase === 'aim' && this.racks[this.team][rock] > 0) this.aim.rock = rock;
  }

  startCharge() {
    if (this.phase !== 'aim') return;
    this.phase = 'charge';
    this.clock = 0;
  }

  cancelCharge() {
    if (this.phase === 'charge') {
      this.phase = 'aim';
      this.charge = 0;
    }
  }

  release() {
    if (this.phase !== 'charge') return;
    const speed = speedForWeight(this.charge);
    this.deliver({ rock: this.aim.rock, turn: this.aim.turn, broomY: this.aim.broomY, speed }, null);
  }

  deliver(shot, plan) {
    this.racks[this.team][shot.rock]--;
    this.before = cloneStones(this.stones);
    this.stone = createStone(this.team, shot.rock);
    launch(this.stone, shot.speed, shot.broomY, shot.turn);
    this.stones.push(this.stone);
    this.plan = plan;
    this.shot = { ...shot, weight: weightForSpeed(shot.speed) };
    this.phase = 'slide';
    this.clock = 0;
    this.sweepClock = 0;
    this.ticks = 0;
    this.touched = false;
    this.listener('release', { team: this.team, shot: this.shot });
  }

  // `brooms` is what the player is doing: { down, side } with side from -1 to 1.
  update(dt, brooms = { down: false, side: 0 }, hurry = false) {
    this.clock += dt;
    if (this.phase === 'think') this.think();
    else if (this.phase === 'charge') this.swingWeight();
    else if (this.phase === 'slide') this.slide(dt * TIME_SCALE * (hurry ? FAST_FORWARD : 1), brooms);
    else if (this.phase === 'settle' && this.clock > 0.9) this.finishStone();
  }

  think() {
    if (!this.plan) {
      const deadline = performance.now() + 7;
      while (performance.now() < deadline) {
        const step = this.thinking.next();
        if (step.done) {
          this.plan = step.value;
          break;
        }
      }
      return;
    }
    Object.assign(this.aim, { broomY: this.plan.broomY, weight: this.plan.weight, turn: this.plan.turn, rock: this.plan.rock });
    if (this.clock > 2) this.deliver(disturb(this.plan, this.skill, this.random), this.plan);
  }

  swingWeight() {
    const beat = (this.clock / CHARGE_SECONDS) % 2;
    this.charge = beat <= 1 ? beat : 2 - beat;
  }

  canSweep() {
    const { stone } = this;
    return this.phase === 'slide' && stone.moving && !stone.out && !this.touched && stone.x > SHEET.nearHogX && this.stamina > 0;
  }

  decideSweep(brooms, simulated) {
    if (!this.canSweep()) return null;
    if (this.isHuman()) return brooms.down ? { power: 1, side: brooms.side } : null;
    this.sweepClock -= simulated;
    if (this.sweepClock > 0) return this.sweep;
    this.sweepClock = 0.7;
    if (this.random.next() > this.skill.sweeps) return null;
    return chooseSweep(this.stones, this.ice, this.stone, this.plan);
  }

  slide(simulated, brooms) {
    this.sweep = this.decideSweep(brooms, simulated);
    const steps = Math.max(1, Math.round(simulated / PHYSICS.step));
    const onHit = (a, b, force) => {
      if (a === this.stone || b === this.stone) this.touched = true;
      this.listener('hit', { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, force, a, b });
    };
    let active = true;
    for (let i = 0; i < steps && active; i++) {
      active = advance(this.stones, this.ice, PHYSICS.step, this.stone, this.sweep, onHit);
      if (++this.ticks % 6 === 0) this.markIce();
    }
    if (this.sweep) this.stamina = Math.max(0, this.stamina - simulated / STAMINA_SECONDS / 1.6);
    else this.stamina = Math.min(1, this.stamina + simulated / 26);
    if (!active) {
      this.phase = 'settle';
      this.clock = 0;
      this.sweep = null;
      this.listener('rest', { stone: this.stone });
    }
  }

  markIce() {
    for (const stone of this.stones) {
      if (stone.moving && !stone.out) this.ice.rub(stone.x, stone.y, 0.2, 0.008);
    }
    if (this.sweep) {
      this.ice.rub(this.stone.x + 0.35, this.stone.y + this.sweep.side * 0.12, 0.26, 0.05);
      this.listener('brush', { x: this.stone.x + 0.42, y: this.stone.y, side: this.sweep.side, heading: this.stone });
    }
  }

  finishStone() {
    if (breaksGuardRule(this.before, this.stones, this.team, this.thrown)) {
      this.stones = this.before;
      this.listener('foul', { team: this.team });
    } else if (this.stone.exit === 'hogged') {
      this.listener('hogged', { team: this.team });
    }
    this.stones = this.stones.filter((stone) => !stone.out);
    this.thrown++;
    this.stone = null;
    if (this.stonesLeft > 0) this.beginTurn();
    else this.finishEnd();
  }

  finishEnd() {
    const result = scoreEnd(this.stones);
    this.endResult = result;
    this.endHammer = this.hammer;
    this.endScores.push([result.team === 0 ? result.points : 0, result.team === 1 ? result.points : 0]);
    if (result.team !== null) this.totals[result.team] += result.points;
    if (result.team === 1 - this.hammer) this.steals[result.team]++;
    this.hammer = nextHammer(result, this.hammer);
    const played = this.endScores.length >= this.options.ends;
    this.over = played && this.totals[0] !== this.totals[1];
    this.phase = 'endOver';
    this.clock = 0;
    this.listener('endOver', { result, over: this.over });
  }

  continueMatch() {
    if (this.phase !== 'endOver') return;
    if (this.over) {
      this.phase = 'matchOver';
      this.listener('matchOver', { winner: this.totals[0] > this.totals[1] ? 0 : 1 });
    } else {
      this.startEnd();
    }
  }

  teamName(team) {
    return TEAMS[team].name;
  }
}
