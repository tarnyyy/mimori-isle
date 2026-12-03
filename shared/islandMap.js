export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;

export const PLAYER_SPEED = 120; // pixels per second
export const SPAWN = { x: 480, y: 450 };

// The walkable ground is one big ellipse
export const ISLAND = { cx: 480, cy: 300, rx: 420, ry: 210 };

// x, y = top-left of the building's footprint (the part on the ground)
// height = how far the wall rises above the footprint
export const BUILDINGS = [
  { id: 'games', label: 'Games House', x: 150, y: 210, w: 140, h: 50, height: 70 },
  { id: 'shell', label: 'Shell Hall',  x: 410, y: 130, w: 140, h: 50, height: 70 },
  { id: 'cafe',  label: 'Cozy Cafe',   x: 670, y: 210, w: 140, h: 50, height: 70 },
];

// x, y = where the trunk meets the ground
export const TREES = [
  { x: 260, y: 170 }, { x: 700, y: 170 },
  { x: 120, y: 320 }, { x: 840, y: 320 },
  { x: 300, y: 440 }, { x: 660, y: 440 },
];

// x, y = bottom center of the fountain
export const FOUNTAIN = { x: 480, y: 348 };

// Spots where "Press E" works: bottom center of each building
export const DOORS = BUILDINGS.map((b) => ({
  id: b.id,
  label: b.label,
  x: b.x + b.w / 2,
  y: b.y + b.h,
}));

// Rectangles nobody can walk into
export const BLOCKERS = [
  ...BUILDINGS.map(({ x, y, w, h }) => ({ x, y, w, h })),
  { x: FOUNTAIN.x - 35, y: FOUNTAIN.y - 18, w: 70, h: 18 },
  ...TREES.map((t) => ({ x: t.x - 8, y: t.y - 5, w: 16, h: 5 })),
];

export function isInsideIsland(x, y) {
  const dx = (x - ISLAND.cx) / ISLAND.rx;
  const dy = (y - ISLAND.cy) / ISLAND.ry;
  return dx * dx + dy * dy <= 1;
}

// Can a character standing with its feet at (x, y) be here?
export function canWalk(x, y) {
  if (!isInsideIsland(x, y)) return false;
  return !BLOCKERS.some(
    (b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h
  );
}