export const SKIN_COLORS = [0xffe0c2, 0xf1c27d, 0xc68642, 0x8d5524];
export const HAIR_COLORS = [0x3b2a20, 0x8a5a2b, 0xf2d16b, 0xd6528a, 0x6bb5ff, 0xf5f5f5];
export const OUTFIT_COLORS = [0xff9ecb, 0x9ecbff, 0xb8f2c8, 0xffe066, 0xcdb4ff, 0xffb38a];
export const HAIR_STYLE_NAMES = ['Short', 'Long', 'Spiky', 'Bun', 'Bob'];
export const OUTFIT_NAMES = ['Tee', 'Stripes', 'Overalls', 'Dress', 'Hoodie'];

export const AVATAR_SIZE = { w: 24, h: 40 };

// How many choices exist for each part
const RANGES = {
  skin: SKIN_COLORS.length,
  hairStyle: HAIR_STYLE_NAMES.length,
  hairColor: HAIR_COLORS.length,
  outfit: OUTFIT_NAMES.length,
  outfitColor: OUTFIT_COLORS.length,
};

const randomInt = (n) => Math.floor(Math.random() * n);

export function randomAvatar() {
  return Object.fromEntries(Object.entries(RANGES).map(([key, n]) => [key, randomInt(n)]));
}

// Returns a safe copy of the avatar, or null if anything is off.
// The server uses this on every save, so nobody can store junk.
export function cleanAvatar(a) {
  if (!a || typeof a !== 'object') return null;
  const out = {};
  for (const [key, count] of Object.entries(RANGES)) {
    const v = a[key];
    if (!Number.isInteger(v) || v < 0 || v >= count) return null;
    out[key] = v;
  }
  return out;
}

export const avatarKey = (a) =>
  `av-${a.skin}-${a.hairStyle}-${a.hairColor}-${a.outfit}-${a.outfitColor}`;

export const toCssColor = (n) => '#' + n.toString(16).padStart(6, '0');

// An avatar is just a list of colored rectangles on a 24 x 40 grid.
// Phaser and the HTML canvas can both draw this list.
export function getAvatarRects(av) {
  const skin = SKIN_COLORS[av.skin];
  const hair = HAIR_COLORS[av.hairColor];
  const top = OUTFIT_COLORS[av.outfitColor];
  const dark = 0x33415c;
  const rects = [];
  const add = (color, x, y, w, h) => rects.push({ color, x, y, w, h });

  // legs
  add(dark, 6, 36, 5, 4);
  add(dark, 13, 36, 5, 4);

  // outfit
  add(top, 4, 20, 16, 16);
  switch (av.outfit) {
    case 1: // stripes
      add(0xffffff, 4, 25, 16, 3);
      add(0xffffff, 4, 31, 16, 3);
      break;
    case 2: // overalls
      add(0x4a6fa5, 4, 28, 16, 8);
      add(0x4a6fa5, 6, 20, 3, 8);
      add(0x4a6fa5, 15, 20, 3, 8);
      break;
    case 3: // dress
      add(top, 2, 30, 20, 6);
      break;
    case 4: // hoodie
      add(top, 3, 18, 18, 4);
      add(0xffffff, 10, 24, 2, 6);
      add(0xffffff, 13, 24, 2, 6);
      break;
    default:
      break;
  }

  // head and face
  add(skin, 2, 4, 20, 16);
  add(dark, 7, 11, 3, 3);
  add(dark, 14, 11, 3, 3);
  add(dark, 10, 16, 4, 1);

  // hair (drawn last, so it sits on top)
  switch (av.hairStyle) {
    case 0: // short
      add(hair, 2, 2, 20, 6);
      break;
    case 1: // long
      add(hair, 2, 2, 20, 6);
      add(hair, 0, 4, 4, 18);
      add(hair, 20, 4, 4, 18);
      break;
    case 2: // spiky
      add(hair, 2, 4, 20, 4);
      add(hair, 3, 1, 4, 4);
      add(hair, 10, 0, 4, 5);
      add(hair, 17, 1, 4, 4);
      break;
    case 3: // bun
      add(hair, 2, 3, 20, 5);
      add(hair, 8, 0, 8, 5);
      break;
    case 4: // bob
      add(hair, 2, 2, 20, 6);
      add(hair, 1, 4, 4, 10);
      add(hair, 19, 4, 4, 10);
      break;
    default:
      break;
  }

  return rects;
}