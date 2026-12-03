import { SPAWN } from '@mimori/shared/islandMap.js';
import { MAX_MOVE_BUDGET } from '@mimori/shared/constants.js';

// socket id -> player
export const players = new Map();

export function createPlayer(id, user) {
  const player = {
    id,                  // the socket id (changes every connection)
    userId: user.id,     // the account id (always the same)
    name: user.username,
    avatar: user.avatar,
    x: SPAWN.x,
    y: SPAWN.y,
    moving: false,
    map: null,
    dirty: false,
    budget: MAX_MOVE_BUDGET,
    lastMoveAt: Date.now(),
  };
  players.set(id, player);
  return player;
}

export function placeAtSpawn(player) {
  player.x = SPAWN.x + (Math.random() * 60 - 30);
  player.y = SPAWN.y + (Math.random() * 20 - 10);
  player.moving = false;
  player.dirty = false;
  player.budget = MAX_MOVE_BUDGET;
  player.lastMoveAt = Date.now();
}

export const removePlayer = (id) => players.delete(id);

export const playersInMap = (map) =>
  [...players.values()].filter((p) => p.map === map);

// Everything others need to draw a player
export const publicInfo = ({ id, name, avatar, x, y, moving }) =>
  ({ id, name, avatar, x, y, moving });

// The tiny version sent many times per second
export const moveInfo = ({ id, x, y, moving }) => ({ id, x, y, moving });