// Every measurement of the rink, in metres, and the constants the whole game shares.
// x runs from the hack to the far backboard, y runs across the sheet.
export const SHEET = {
  length: 43.2,
  halfWidth: 2.375,
  hackX: 0.6,
  releaseX: 3.66,
  nearHogX: 10.06,
  hogX: 32.0,
  teeX: 38.4,
  backX: 40.23,
  ringRadii: [1.83, 1.22, 0.61, 0.15],
};

export const STONE_RADIUS = 0.17;
export const STONES_PER_TEAM = 8;

export const PHYSICS = {
  step: 1 / 120,
  planStep: 1 / 40,
  glide: 0.11, // deceleration on fresh pebble, m/s^2
  curl: 0.0155, // sideways pull at a crawl
  curlSoftness: 0.3, // how early in the slide the curl wakes up
  sweepGlide: 0.12, // friction the brooms take away
  laneGlide: 0.1, // friction a fully polished lane takes away
  sweepHold: 0.6, // curl the brooms take away
  laneHold: 0.35, // curl a polished lane takes away
  sweepSteer: 0.0105, // pull toward the side being brushed
  restSpeed: 0.012,
};

export const TIME_SCALE = 2.4;
export const FAST_FORWARD = 2.5;

export const TEAMS = [
  { name: 'Lanterns', color: '#ffb224', dark: '#8a5200', glow: '255,178,36' },
  { name: 'Nightjars', color: '#9b6bff', dark: '#3d2190', glow: '155,107,255' },
];

export const VIEW = { width: 1280, height: 800, scale: 104, sheetY: 392, houseCamX: 35.95 };
