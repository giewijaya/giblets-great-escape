// A tiny seeded generator (mulberry32) so a ?seed=N run is the same run every
// time: the screenshots are reproducible and a bug can be replayed exactly.

export function createRandom(seed) {
  let state = seed >>> 0;
  return function random() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [min, max] from the generator. */
export function randomInt(random, min, max) {
  return min + Math.floor(random() * (max - min + 1));
}

/** One of the array's entries, picked by the generator. */
export function randomPick(random, entries) {
  return entries[Math.floor(random() * entries.length)];
}
