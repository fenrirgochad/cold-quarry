// A small seeded generator, so a match can be replayed from its seed.
export function createRandom(seed = 1) {
  let state = seed >>> 0 || 1;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (low, high) => low + (high - low) * next(),
    bell: (spread) => (next() + next() + next() + next() - 2) * spread * 1.73,
    pick: (list) => list[Math.floor(next() * list.length)],
  };
}
