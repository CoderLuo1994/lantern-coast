// Tunables of Lantern Coast: sizes, speeds, colours and the day timer.

export const TILE = 32;
export const MAP_W = 96;
export const MAP_H = 72;

export const STEP = 1 / 60;
export const MAX_FRAME = 0.25;

export const WALK_SPEED = 92;
export const BIKE_SPEED = 210;
export const BOAT_SPEED = 175;

export const DAY_LENGTH = 300; // seconds from dawn to dusk: deliver before it runs out

export const COLORS = {
  deep: '#12384f',
  shallow: '#1d5f7d',
  foam: '#3f8fa8',
  sand: '#d9c48a',
  sandEdge: '#c4ac70',
  grass: '#4f7d3f',
  grassDark: '#3d6332',
  forest: '#2f4f2a',
  rock: '#6f6f73',
  road: '#8a7a5c',
  roadEdge: '#6f6249',
  duskSky: '#f0a35e',
  night: '#0b1620',
};

export const LANDMARKS = [
  { id: 'harbor', name: 'Harbor', x: 14, y: 52 },
  { id: 'lighthouse', name: 'Lighthouse', x: 84, y: 12 },
  { id: 'market', name: 'Market', x: 40, y: 26 },
  { id: 'ruins', name: 'Old Ruins', x: 70, y: 56 },
  { id: 'bridge', name: 'Stone Bridge', x: 26, y: 12 },
  { id: 'orchard', name: 'Sunset Orchard', x: 56, y: 44 },
];

export const DELIVERIES = ['harbor', 'market', 'bridge', 'lighthouse', 'ruins', 'orchard'];

export const BEST_KEY = 'lantern-coast-best';
