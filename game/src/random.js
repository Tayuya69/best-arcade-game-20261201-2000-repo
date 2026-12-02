// A tiny seeded random source so a screenshot seed always replays the same
// night. Mulberry32: short, fast, and good enough for spawn rolls — the
// game never needs cryptographic randomness, only repeatability.
export function makeRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Roll a value in [min, max) from a next() function.
export function between(next, min, max) {
  return min + next() * (max - min);
}

// Pick one element of an array using a next() function.
export function pick(next, list) {
  return list[Math.floor(next() * list.length)];
}
