// Shells to find: small rewards scattered on the coast's dry ground, each one taken once.

import { MAP_H, MAP_W, TILE } from './constants.js';
import { createRandom } from './random.js';

const COUNT = 28;

export function createPickups(seed, terrain) {
  const random = createRandom(seed ^ 0x5eed);
  const shells = [];
  let guard = 0;
  while (shells.length < COUNT && guard < 4000) {
    guard += 1;
    const tx = 2 + Math.floor(random() * (MAP_W - 4));
    const ty = 2 + Math.floor(random() * (MAP_H - 4));
    if (!terrain.isLandTile(tx, ty)) continue;
    shells.push({ x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2, taken: false });
  }

  return {
    shells,
    /** Takes any shell within reach of (x, y); returns how many were taken. */
    collect(x, y) {
      let got = 0;
      for (const s of shells) {
        if (s.taken) continue;
        if (Math.hypot(s.x - x, s.y - y) < 22) {
          s.taken = true;
          got += 1;
        }
      }
      return got;
    },
    remaining() {
      return shells.filter((s) => !s.taken).length;
    },
    reset() {
      for (const s of shells) s.taken = false;
    },
  };
}
