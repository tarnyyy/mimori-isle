import { EVENTS } from '@mimori/shared/events.js';
import { canWalk } from '@mimori/shared/islandMap.js';
import { MAX_SPEED, MAX_MOVE_BUDGET } from '@mimori/shared/constants.js';
import { players } from '../game/world.js';

export function registerMovement(socket) {
  socket.on(EVENTS.PLAYER_MOVE, (data) => {
    const player = players.get(socket.id);
    if (!player || !player.map) return;
    if (!data || !Number.isFinite(data.x) || !Number.isFinite(data.y)) return;

    // Each player earns "movement budget" over time, up to a cap
    const now = Date.now();
    const seconds = Math.min((now - player.lastMoveAt) / 1000, 0.5);
    player.lastMoveAt = now;
    player.budget = Math.min(player.budget + MAX_SPEED * seconds, MAX_MOVE_BUDGET);

    const distance = Math.hypot(data.x - player.x, data.y - player.y);

    // Too far too fast, or standing somewhere solid: say no
    if (distance > player.budget + 1 || !canWalk(data.x, data.y)) {
      socket.emit(EVENTS.PLAYER_CORRECT, { x: player.x, y: player.y });
      return;
    }

    player.budget -= distance;
    player.x = data.x;
    player.y = data.y;
    player.moving = data.moving === true;
    player.dirty = true;
  });
}