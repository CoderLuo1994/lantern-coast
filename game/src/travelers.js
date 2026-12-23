// The traveler and what they ride: on foot, a bike on land, a boat on water. Vehicles wait where
// the world puts them and are swapped with the interact key when the traveler is close.

import { TILE, WALK_SPEED, BIKE_SPEED, BOAT_SPEED } from './constants.js';

export const FOOT = 0;
export const BIKE = 1;
export const BOAT = 2;

const SPEED = [WALK_SPEED, BIKE_SPEED, BOAT_SPEED];
const MODE_NAMES = ['on foot', 'on the bike', 'in the boat'];
const RADIUS = 9;

export function createTraveler(terrain, spawnTile) {
  const state = {
    x: spawnTile.x * TILE + TILE / 2,
    y: spawnTile.y * TILE + TILE / 2,
    mode: FOOT,
    facing: 0,
    moving: false,
    carried: 0,
    shells: 0,
    rideBobbing: 0,
  };
  const vehicles = [
    { kind: BIKE, x: 0, y: 0, taken: false },
    { kind: BOAT, x: 0, y: 0, taken: false },
    { kind: BOAT, x: 0, y: 0, taken: false },
  ];
  // The bike waits at the market and the boats at the harbor and the ruins.
  const place = (v, markId, prefer) => {
    const m = terrain.markById.get(markId);
    for (let r = 0; r < 12; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const tx = m.x + dx;
          const ty = m.y + dy;
          if (prefer === 'water' ? terrain.isWaterTile(tx, ty) : terrain.isLandTile(tx, ty)) {
            v.x = tx * TILE + TILE / 2;
            v.y = ty * TILE + TILE / 2;
            return;
          }
        }
      }
    }
    v.x = m.x * TILE + TILE / 2;
    v.y = m.y * TILE + TILE / 2;
  };
  place(vehicles[0], 'market', 'land');
  place(vehicles[1], 'harbor', 'water');
  place(vehicles[2], 'ruins', 'water');

  const allowed = (mode, wx, wy) => (mode === BOAT ? terrain.canFloat(wx, wy) : terrain.canWalk(wx, wy));

  /** Moves by (dx, dy), sliding along whichever axis is free. */
  function moveBy(dx, dy, mode) {
    let moved = false;
    if (allowed(mode, state.x + dx, state.y)) {
      state.x += dx;
      moved = true;
    }
    if (allowed(mode, state.x, state.y + dy)) {
      state.y += dy;
      moved = true;
    }
    return moved;
  }

  /** The nearest vehicle within reach, or null. */
  function vehicleNear() {
    let best = null;
    let bestD = 34;
    for (const v of vehicles) {
      if (v.taken) continue;
      const d = Math.hypot(v.x - state.x, v.y - state.y);
      if (d < bestD) {
        best = v;
        bestD = d;
      }
    }
    return best;
  }

  function mount(v) {
    if (state.mode !== FOOT) return 'already riding';
    if (v.kind === BIKE ? !terrain.canWalk(v.x, v.y) : !terrain.canFloat(v.x, v.y)) return 'cannot board here';
    v.taken = true;
    state.mode = v.kind;
    state.x = v.x;
    state.y = v.y;
    return `boarded the ${v.kind === BIKE ? 'bike' : 'boat'}`;
  }

  function dismount() {
    if (state.mode === FOOT) return 'on foot already';
    const v = vehicles.find((u) => u.taken && u.kind === state.mode);
    if (v) {
      v.taken = false;
      v.x = state.x;
      v.y = state.y;
    }
    state.mode = FOOT;
    return 'back on foot';
  }

  return {
    state,
    vehicles,
    modeName() {
      return MODE_NAMES[state.mode];
    },
    vehicleNear,
    mount,
    dismount,
    /** Advances one step: `move` is {x, y} from the keys, `dt` seconds. Returns the distance moved. */
    step(dt, move) {
      const len = Math.hypot(move.x, move.y);
      state.moving = len > 0;
      if (!state.moving) {
        state.rideBobbing *= 0.9;
        return 0;
      }
      const speed = SPEED[state.mode] * (dt * 60);
      const dx = (move.x / len) * speed;
      const dy = (move.y / len) * speed;
      state.facing = Math.atan2(dy, dx);
      const ok = moveBy(dx, dy, state.mode);
      state.rideBobbing += dt * 8;
      return ok ? speed : 0;
    },
    /** The tile the traveler stands on, for interactions. */
    markNear(radius = TILE * 1.2) {
      return terrain.markNear(state.x, state.y, radius);
    },
    radius: RADIUS,
  };
}
