// The game loop: reads the player, advances the match, draws the frame and moves between screens.
import { SHEET, TEAMS, VIEW } from './config.js';
import { createInput } from './input.js';
import { Match } from './match.js';
import { createMenu } from './menu.js';
import { createScene } from './scene.js';
import { createSound } from './sound.js';
import { HANDLE, METER, overBench, rackSlotAt } from './hud.js';
import { ROCKS, ROCK_ORDER } from './rocks.js';
import { callForWeight } from './weights.js';
import { stageShot } from './staging.js';

const canvas = document.getElementById('rink');
const g = canvas.getContext('2d');
const input = createInput(canvas);
const scene = createScene(g);
const sound = createSound();
const settings = { players: 1, skill: 'club', ends: 4, rules: 'quarry' };
const menu = createMenu(settings);

let match = null;
let screen = 'title';
let returnTo = 'title';
let clock = 0;
let lastFrame = 0;

function resize() {
  const fit = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  const density = Math.min(2, fit * (window.devicePixelRatio || 1));
  canvas.width = Math.round(VIEW.width * density);
  canvas.height = Math.round(VIEW.height * density);
  canvas.style.width = `${VIEW.width * fit}px`;
  canvas.style.height = `${VIEW.height * fit}px`;
}

const reactions = {
  endStart({ end, hammer }) {
    if (end === 1) scene.ice.clearMarks();
    else scene.ice.fadeMarks(0.4);
    scene.effects.say(`End ${end}`, '#fff6df', `${TEAMS[hammer].name} have the hammer`, 2.2);
  },
  turn({ team, human }) {
    scene.ice.fadeMarks(0.86);
    if (human && settings.players === 2) scene.effects.say(`${TEAMS[team].name} to throw`, TEAMS[team].color, '', 1.4);
  },
  release({ team, shot }) {
    sound.release();
    const call = callForWeight(shot.weight).name;
    if (match && !match.isHuman(team)) {
      scene.effects.say(match.plan.name, TEAMS[team].color, `${ROCKS[shot.rock].name}, ${call.toLowerCase()}`, 2);
      return;
    }
    const miss = shot.weight - match.aim.weight;
    if (Math.abs(miss) < 0.02) scene.effects.say('Right on the weight', '#8ce0c0');
    else if (miss < 0) scene.effects.say(miss < -0.07 ? 'Light! Get the brooms down' : 'A touch light: sweep it', '#ffd27a');
    else scene.effects.say(miss > 0.07 ? 'Heavy! Leave it alone' : 'A touch heavy', '#ff9c7a');
  },
  hit({ x, y, force, a, b }) {
    sound.knock(force, a.rock, b.rock);
    scene.effects.impact(x, y, force, a.team);
    scene.camera.knock(force * 0.28);
  },
  brush({ x, y, side, heading }) {
    sound.scrub();
    scene.ice.brush(x, y, side, heading);
    scene.effects.frost(x, y, side);
  },
  rest() {},
  foul({ team }) {
    sound.whistle();
    scene.effects.say('Guard rule', '#ff9c7a', `${TEAMS[team].name} knocked out a guard before the sixth stone: all put back`, 3);
  },
  hogged({ team }) {
    sound.blank();
    scene.effects.say('Hogged', '#ff9c7a', `${TEAMS[team].name} came up short of the hog line`, 2.2);
  },
  endOver({ result }) {
    if (result.team === null) sound.blank();
    else sound.score(result.points);
  },
  matchOver() {
    sound.score(4);
  },
};

const react = (kind, detail) => reactions[kind](detail);

function newMatch(seed = Date.now() & 0xffffff) {
  scene.effects.clear();
  match = new Match({ ...settings, seed }, react);
  scene.camera.jump(VIEW.houseCamX);
  screen = 'play';
}

function takeAim(dt) {
  const { aim } = match;
  if (match.phase === 'aim') {
    if (input.mouseMoved && !overBench(input.y)) aim.broomY = scene.camera.toSheetY(input.y);
    const nudge = (input.isHeld('ArrowDown') ? 1 : 0) - (input.isHeld('ArrowUp') ? 1 : 0);
    aim.broomY += nudge * dt * (input.isHeld('ShiftLeft', 'ShiftRight') ? 0.15 : 0.9);
    const lift = (input.isHeld('KeyW', 'ArrowRight') ? 1 : 0) - (input.isHeld('KeyS', 'ArrowLeft') ? 1 : 0);
    aim.weight += lift * dt * 0.22 - input.wheel * 0.012;
    aim.weight = Math.max(0.05, Math.min(1, aim.weight));
    aim.broomY = Math.max(-2.3, Math.min(2.3, aim.broomY));
  }
  for (const press of input.presses) {
    const digit = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(press);
    if (digit >= 0) match.chooseRock(ROCK_ORDER[digit]);
    if (press === 'KeyQ') aim.turn = -1;
    if (press === 'KeyE') aim.turn = 1;
    if (press === 'Space') match.startCharge();
  }
  for (const click of input.clicks) {
    if (click.button === 2) {
      if (match.phase === 'charge') match.cancelCharge();
      else aim.turn *= -1;
    } else if (overBench(click.y)) {
      clickBench(click);
    } else {
      match.startCharge();
    }
  }
  if (match.phase === 'charge' && !input.mouseDown && !input.isHeld('Space') && match.clock > 0.05) match.release();
}

function clickBench(click) {
  const rock = rackSlotAt(click.x, click.y);
  if (rock) match.chooseRock(rock);
  else if (click.x >= HANDLE.x && click.x <= HANDLE.x + HANDLE.width && click.y <= HANDLE.y + HANDLE.height) match.aim.turn *= -1;
  else if (click.x >= METER.x && click.x <= METER.x + METER.width) match.aim.weight = Math.max(0.05, (click.x - METER.x) / METER.width);
  sound.click();
}

function readBrooms() {
  const keyed = (input.isHeld('ArrowDown') ? 1 : 0) - (input.isHeld('ArrowUp') ? 1 : 0);
  const pointed = match.stone ? (scene.camera.toSheetY(input.y) - match.stone.y) / 0.8 : 0;
  const side = input.mouseDown ? Math.max(-1, Math.min(1, Math.abs(pointed) < 0.2 ? 0 : pointed)) : keyed;
  return { down: input.mouseDown || input.isHeld('Space'), side };
}

function play(dt) {
  if (input.presses.includes('Escape')) {
    screen = 'pause';
    return;
  }
  const human = match.isHuman();
  if (human && (match.phase === 'aim' || match.phase === 'charge')) takeAim(dt);
  match.update(dt, readBrooms(), input.isHeld('KeyF'));
  const { stone } = match;
  if (match.phase === 'slide') {
    for (const moving of match.stones) if (moving.moving && !moving.out) scene.ice.track(moving);
    sound.slide(match.stones.reduce((top, s) => (s.out ? top : Math.max(top, Math.hypot(s.vx, s.vy))), 0));
    scene.camera.follow(stone.out || match.touched ? VIEW.houseCamX : stone.x + 1.6, dt);
  } else {
    sound.slide(0);
    scene.camera.follow(match.isDelivering() ? SHEET.releaseX : VIEW.houseCamX, dt * 1.4);
  }
  if (match.phase === 'endOver' && match.clock > 0.6) press(menu.read(input, 'endOver'));
  if (match.phase === 'matchOver') screen = 'matchOver';
}

function press(action) {
  if (!action) return;
  sound.start();
  sound.click();
  if (action === 'play' || action === 'again') newMatch();
  else if (action === 'help') {
    returnTo = screen;
    screen = 'help';
  } else if (action === 'back') screen = returnTo;
  else if (action === 'resume') screen = 'play';
  else if (action === 'next') match.continueMatch();
  else if (action === 'title') {
    match = null;
    screen = 'title';
  }
}

function drawFrame(dt) {
  g.setTransform(canvas.width / VIEW.width, 0, 0, canvas.height / VIEW.height, 0, 0);
  scene.draw(match, clock, dt);
  if (match) scene.drawInterface(match);
  if (screen === 'title') menu.drawTitle(g, input, clock);
  else if (screen === 'help') menu.drawHelp(g, input);
  else if (screen === 'pause') menu.drawPause(g, input);
  else if (screen === 'matchOver') menu.drawResults(g, input, match);
  else if (match.phase === 'endOver') menu.drawEndCard(g, input, match);
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000 || 0.016);
  lastFrame = now;
  clock += dt;
  if (input.clicks.length > 0 || input.presses.length > 0) sound.start();
  if (input.presses.includes('KeyM')) sound.toggleMute();
  if (screen === 'play') play(dt);
  else {
    sound.slide(0);
    press(menu.read(input, screen));
    if (screen === 'title') scene.camera.jump(SHEET.teeX - 5 + Math.sin(clock * 0.12) * 2.4);
  }
  scene.effects.update(dt);
  drawFrame(dt);
  input.endFrame();
  requestAnimationFrame(frame);
}

// Lets a play-test read where the match stands.
window.coldQuarry = { get match() { return match; }, get screen() { return screen; } };

window.addEventListener('resize', resize);
resize();
const wanted = new URLSearchParams(location.search);
if (wanted.has('shot')) {
  match = stageShot(wanted.get('shot'), Number(wanted.get('seed') ?? 1), scene, react, (staged) => {
    match = staged;
  });
  screen = match ? 'play' : 'title';
  clock = 1.3;
  const holdStill = () => {
    drawFrame(0);
    requestAnimationFrame(holdStill);
  };
  holdStill();
  document.title = 'staged';
} else {
  requestAnimationFrame(frame);
}
