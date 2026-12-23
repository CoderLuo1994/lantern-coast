// The island world: a height field over the map grid, its terrain classes, landmarks snapped to
// land, and roads between them. Nothing here knows about pixels or players: it answers what is at
// a point and whether a walker or a boat may go there.

import { MAP_H, MAP_W, LANDMARKS, TILE } from './constants.js';
import { createRandom } from './random.js';

export const DEEP = 0;
export const SHALLOW = 1;
export const SAND = 2;
export const GRASS = 3;
export const FOREST = 4;
export const ROCK = 5;
export const ROAD = 6;

export const TERRAIN_NAMES = ['deep water', 'shallows', 'beach', 'grass', 'forest', 'rocky ground', 'road'];

const ISLAND_SEEDS = [
  { x: 0.28, y: 0.62, r: 0.34 },
  { x: 0.62, y: 0.34, r: 0.3 },
  { x: 0.8, y: 0.7, r: 0.24 },
  { x: 0.16, y: 0.2, r: 0.18 },
];

function smooth(t) {
  return t * t * (3 - 2 * t);
}

/** Value noise on a lattice of `cells` per axis, summed over octaves. */
function noiseField(random, cells, octaves) {
  const layers = [];
  for (let o = 0; o < octaves; o++) {
    const n = cells * 2 ** o;
    const grid = Array.from({ length: n + 1 }, () => Array.from({ length: n + 1 }, () => random()));
    layers.push({ n, grid });
  }
  return (u, v) => {
    let sum = 0;
    let amp = 1;
    let total = 0;
    for (const { n, grid } of layers) {
      const x = u * n;
      const y = v * n;
      const x0 = Math.floor(x);
      const y0 = Math.floor(y);
      const fx = smooth(x - x0);
      const fy = smooth(y - y0);
      const g = (i, j) => grid[Math.min(j, n)][Math.min(i, n)];
      const top = g(x0, y0) * (1 - fx) + g(x0 + 1, y0) * fx;
      const bottom = g(x0, y0 + 1) * (1 - fx) + g(x0 + 1, y0 + 1) * fx;
      sum += amp * (top * (1 - fy) + bottom * fy);
      total += amp;
      amp *= 0.5;
    }
    return sum / total;
  };
}

function heightAt(u, v, noise) {
  let island = 0;
  for (const s of ISLAND_SEEDS) {
    const dx = (u - s.x) / s.r;
    const dy = (v - s.y) / s.r;
    island = Math.max(island, 1 - Math.sqrt(dx * dx + dy * dy));
  }
  const warp = noise(u * 3, v * 3);
  return island * 0.9 + warp * 0.35 - 0.18;
}

export function createTerrain(seed) {
  const random = createRandom(seed);
  const noise = noiseField(random, 4, 4);
  const tiles = new Uint8Array(MAP_W * MAP_H);
  const heights = new Float32Array(MAP_W * MAP_H);
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const h = heightAt(x / MAP_W, y / MAP_H, noise);
      heights[y * MAP_W + x] = h;
      let t = DEEP;
      if (h > 0.62) t = ROCK;
      else if (h > 0.42) t = FOREST;
      else if (h > 0.22) t = GRASS;
      else if (h > 0.08) t = SAND;
      else if (h > 0.02) t = SHALLOW;
      tiles[y * MAP_W + x] = t;
    }
  }

  const at = (x, y) => (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H ? DEEP : tiles[y * MAP_W + x]);
  const set = (x, y, t) => {
    if (x >= 0 && y >= 0 && x < MAP_W && y < MAP_H) tiles[y * MAP_W + x] = t;
  };
  const isLand = (t) => t !== DEEP && t !== SHALLOW;

  // Landmarks sit on the nearest land tile to where the constants place them.
  const marks = LANDMARKS.map((m) => {
    let best = null;
    for (let r = 0; r < 20 && best === null; r++) {
      for (let dy = -r; dy <= r && best === null; dy++) {
        for (let dx = -r; dx <= r && best === null; dx++) {
          const x = m.x + dx;
          const y = m.y + dy;
          if (isLand(at(x, y)) && Math.max(Math.abs(dx), Math.abs(dy)) === r) best = { x, y };
        }
      }
    }
    const spot = best ?? { x: m.x, y: m.y };
    // A small clearing around each landmark keeps it reachable.
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!isLand(at(spot.x + dx, spot.y + dy))) set(spot.x + dx, spot.y + dy, SAND);
    return { ...m, x: spot.x, y: spot.y };
  });
  const markById = new Map(marks.map((m) => [m.id, m]));

  // Roads run between consecutive landmarks, drawn as an L path that prefers dry ground and
  // becomes a short bridge over water rather than detouring for ever.
  function roadLine(a, b) {
    const corners = [
      { x: a.x, y: b.y },
      { x: b.x, y: a.y },
    ];
    const mid = corners.reduce((best, c) => (heights[c.y * MAP_W + c.x] > heights[best.y * MAP_W + best.x] ? c : best));
    const legs = [
      [a, mid],
      [mid, b],
    ];
    for (const [p, q] of legs) {
      let x = p.x;
      let y = p.y;
      while (x !== q.x || y !== q.y) {
        if (x !== q.x && (Math.abs(q.x - x) >= Math.abs(q.y - y) || y === q.y)) x += Math.sign(q.x - x);
        else y += Math.sign(q.y - y);
        if (!isLand(at(x, y))) set(x, y, ROAD);
        else if (at(x, y) !== ROAD) set(x, y, ROAD);
      }
    }
  }
  const route = ['harbor', 'market', 'bridge', 'lighthouse', 'ruins', 'orchard', 'harbor'];
  for (let i = 0; i < route.length - 1; i++) roadLine(markById.get(route[i]), markById.get(route[i + 1]));

  /** Terrain code at a tile. */
  const tileAtTile = (x, y) => at(x, y);

  return {
    tiles,
    marks,
    markById,
    tileAtTile,
    isLandTile(tx, ty) {
      return isLand(at(tx, ty));
    },
    isWaterTile(tx, ty) {
      const t = at(tx, ty);
      return t === DEEP || t === SHALLOW;
    },
    /** Terrain code at world pixel coordinates. */
    tileAt(wx, wy) {
      return at(Math.floor(wx / TILE), Math.floor(wy / TILE));
    },
    /** Walkers cross land and roads; shallow water only on foot is refused. */
    canWalk(wx, wy) {
      return isLand(at(Math.floor(wx / TILE), Math.floor(wy / TILE)));
    },
    /** Boats cross water (deep and shallow). */
    canFloat(wx, wy) {
      const t = at(Math.floor(wx / TILE), Math.floor(wy / TILE));
      return t === DEEP || t === SHALLOW;
    },
    /** The nearest landmark within `radius` pixels of a world point, or null. */
    markNear(wx, wy, radius) {
      let best = null;
      let bestD = radius;
      for (const m of marks) {
        const d = Math.hypot(m.x * TILE + TILE / 2 - wx, m.y * TILE + TILE / 2 - wy);
        if (d < bestD) {
          best = m;
          bestD = d;
        }
      }
      return best;
    },
  };
}
