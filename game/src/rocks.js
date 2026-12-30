// The four rocks cut from the quarry. Each one slides, curls and hits in its own way.
export const ROCKS = {
  granite: {
    key: 'granite', name: 'Granite', mass: 1, curl: 1, drag: 1, bounce: 0.84,
    note: 'The honest stone. Draws, guards, hits.',
    base: '#8f99a3', fleck: ['#c9d1d8', '#59636d', '#e8edf0'],
  },
  basalt: {
    key: 'basalt', name: 'Basalt', mass: 1.5, curl: 0.62, drag: 1, bounce: 0.88,
    note: 'Heavy and straight. Drives through a crowd.',
    base: '#3c434c', fleck: ['#59626d', '#20252b', '#7b8590'],
  },
  slate: {
    key: 'slate', name: 'Slate', mass: 0.78, curl: 1.75, drag: 1, bounce: 0.8,
    note: 'Light and bendy. Curls in behind a guard.',
    base: '#5f7f92', fleck: ['#87a9bb', '#3f5a6a', '#a9c6d4'],
  },
  soapstone: {
    key: 'soapstone', name: 'Soapstone', mass: 1.1, curl: 0.95, drag: 1, bounce: 0.2,
    note: 'Dead soft. Sticks where it lands.',
    base: '#b9b39c', fleck: ['#d8d3bf', '#8d8872', '#efeadb'],
  },
};

export const ROCK_ORDER = ['granite', 'basalt', 'slate', 'soapstone'];

export const RACKS = {
  quarry: { granite: 4, basalt: 2, slate: 1, soapstone: 1 },
  club: { granite: 8, basalt: 0, slate: 0, soapstone: 0 },
};

export function freshRack(rules) {
  return { ...RACKS[rules] };
}

export function firstAvailable(rack, preferred) {
  if (rack[preferred] > 0) return preferred;
  return ROCK_ORDER.find((key) => rack[key] > 0) ?? null;
}
