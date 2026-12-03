import { randomInt } from 'node:crypto';
import { ROOM_CODE_LENGTH, ROOM_MAX_ROOMS } from '@mimori/shared/constants.js';

// No 0/O or 1/I, so codes are easy to read out loud
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// Errors with a message that is safe and friendly to show to players
export class RoomError extends Error {}

const toMember = (p) => ({ id: p.id, userId: p.userId, name: p.name, avatar: p.avatar });

// What a client is allowed to know about a room
export function summary(room) {
  return {
    code: room.code,
    name: room.name,
    game: room.game,
    visibility: room.visibility,
    maxPlayers: room.maxPlayers,
    hostId: room.hostId,
    status: room.status,
    players: [...room.players.values()].map(({ id, name, avatar }) => ({ id, name, avatar })),
  };
}

class RoomManager {
  rooms = new Map();   // room code -> room
  roomOf = new Map();  // socket id -> room code

  codeOf(socketId) {
    return this.roomOf.get(socketId) ?? null;
  }

  makeCode() {
    for (let attempt = 0; attempt < 20; attempt++) {
      let code = '';
      for (let i = 0; i < ROOM_CODE_LENGTH; i++) code += ALPHABET[randomInt(ALPHABET.length)];
      if (!this.rooms.has(code)) return code;
    }
    throw new RoomError('Too many rooms right now. Try again in a moment!');
  }

  // Returns { room, previous }. "previous" describes the room the player had to leave, if any.
  create(player, { game, visibility, maxPlayers }) {
    if (this.rooms.size >= ROOM_MAX_ROOMS) {
      throw new RoomError('The Games House is full right now. Try again soon!');
    }

    const previous = this.leave(player.id);
    const code = this.makeCode();
    const room = {
      code,
      name: `${player.name}'s room`,
      game,
      visibility,
      maxPlayers,
      hostId: player.id,
      players: new Map([[player.id, toMember(player)]]),
      status: 'waiting',
      createdAt: Date.now(),
    };

    this.rooms.set(code, room);
    this.roomOf.set(player.id, code);
    return { room, previous };
  }

  join(player, rawCode) {
    const code = String(rawCode ?? '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    const room = this.rooms.get(code);

    // Check everything BEFORE changing anything
    if (!room) throw new RoomError('Hmm, no room with that code.');
    if (room.players.has(player.id)) return { room, previous: null };
    if (room.status !== 'waiting') throw new RoomError('That game has already started.');
    if (room.players.size >= room.maxPlayers) {
      throw new RoomError('That room is full. Try another or make your own!');
    }

    const previous = this.leave(player.id);
    room.players.set(player.id, toMember(player));
    this.roomOf.set(player.id, code);
    return { room, previous };
  }

  // Returns { room, closed } or null if the player wasn't in a room
  leave(socketId) {
    const code = this.roomOf.get(socketId);
    if (!code) return null;
    this.roomOf.delete(socketId);

    const room = this.rooms.get(code);
    if (!room) return null;

    room.players.delete(socketId);

    if (room.players.size === 0) {
      this.rooms.delete(code);
      return { room, closed: true };
    }

    // If the host left, the longest-waiting player takes over
    if (room.hostId === socketId) room.hostId = room.players.keys().next().value;
    return { room, closed: false };
  }

  // Public rooms for the lobby list
  list() {
    return [...this.rooms.values()]
      .filter((r) => r.visibility === 'public' && r.status === 'waiting')
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((r) => ({
        code: r.code,
        name: r.name,
        game: r.game,
        count: r.players.size,
        maxPlayers: r.maxPlayers,
      }));
  }
}

export const roomManager = new RoomManager();