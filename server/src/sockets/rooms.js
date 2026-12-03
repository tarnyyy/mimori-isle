import { z } from 'zod';
import { EVENTS } from '@mimori/shared/events.js';
import {
  GAMES, ROOM_MIN_PLAYERS, ROOM_MAX_PLAYERS, ROOM_CREATE_COOLDOWN_MS,
} from '@mimori/shared/constants.js';
import { players } from '../game/world.js';
import { roomManager, RoomError, summary } from '../game/RoomManager.js';

const createSchema = z.object({
  game: z.enum(GAMES),
  visibility: z.enum(['public', 'private']),
  maxPlayers: z.number().int().min(ROOM_MIN_PLAYERS).max(ROOM_MAX_PLAYERS),
});

const joinSchema = z.object({ code: z.string().max(20) });

const socketRoom = (code) => `room:${code}`;

// Send the latest room details to everyone inside it
function broadcast(io, room) {
  io.to(socketRoom(room.code)).emit(EVENTS.ROOM_UPDATE, summary(room));
}

// The manager tells us which room a player had to leave. We update the network side.
function applyPrevious(io, socket, previous) {
  if (!previous) return;
  socket.leave(socketRoom(previous.room.code));
  if (!previous.closed) broadcast(io, previous.room);
}

// Also used when a player disconnects
export function leaveRoom(io, socket) {
  applyPrevious(io, socket, roomManager.leave(socket.id));
}

// Runs a handler and sends back { ok, ... } or { ok: false, error }
function respond(ack, fn) {
  const reply = typeof ack === 'function' ? ack : () => {}; // clients can't crash us by skipping the ack
  try {
    reply({ ok: true, ...fn() });
  } catch (err) {
    if (err instanceof RoomError) {
      reply({ ok: false, error: err.message });
    } else if (err instanceof z.ZodError) {
      reply({ ok: false, error: 'That request looked a bit odd. Try again!' });
    } else {
      console.error(err);
      reply({ ok: false, error: 'Something went wrong. Try again!' });
    }
  }
}

export function registerRooms(io, socket) {
  socket.on(EVENTS.ROOM_LIST, (data, ack) =>
    respond(ack, () => ({ rooms: roomManager.list() }))
  );

  socket.on(EVENTS.ROOM_CREATE, (data, ack) =>
    respond(ack, () => {
      const player = players.get(socket.id);
      if (!player) throw new RoomError('Hold on, still getting you set up!');

      const now = Date.now();
      if (now - (player.lastRoomAt ?? 0) < ROOM_CREATE_COOLDOWN_MS) {
        throw new RoomError('Easy there! Wait a moment before making another room.');
      }

      const input = createSchema.parse(data);
      const { room, previous } = roomManager.create(player, input);
      player.lastRoomAt = now;

      applyPrevious(io, socket, previous);
      socket.join(socketRoom(room.code));
      return { room: summary(room) };
    })
  );

  socket.on(EVENTS.ROOM_JOIN, (data, ack) =>
    respond(ack, () => {
      const player = players.get(socket.id);
      if (!player) throw new RoomError('Hold on, still getting you set up!');

      const input = joinSchema.parse(data);
      const { room, previous } = roomManager.join(player, input.code);

      applyPrevious(io, socket, previous);
      socket.join(socketRoom(room.code));
      broadcast(io, room); // everyone inside, including the newcomer, sees the new player list
      return { room: summary(room) };
    })
  );

  socket.on(EVENTS.ROOM_LEAVE, (data, ack) =>
    respond(ack, () => {
      leaveRoom(io, socket);
      return {};
    })
  );
}