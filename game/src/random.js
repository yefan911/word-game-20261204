// A small seeded random source (mulberry32), so a seed always deals the same words, tray order
// and decoys. The game takes its seed from ?seed=N or from Math.random at boot.
export function createRandom(seed) {
  let a = seed >>> 0;
  return {
    next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    int(below) {
      return Math.floor(this.next() * below);
    },
  };
}

/** Fisher-Yates shuffle of a copy, using the seeded source. */
export function shuffle(random, items) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = random.int(i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
