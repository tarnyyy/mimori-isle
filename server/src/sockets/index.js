import { registerRooms, leaveRoom } from './rooms.js';
import { EVENTS } from '@mimori/shared/events.js';
import { MAPS, BROADCAST_INTERVAL_MS } from '@mimori/shared/constants.js';
import {
  players, createPlayer, removePlayer, placeAtSpawn,
  playersInMap, publicInfo, moveInfo,
} from '../game/world.js';
import { socketAuth } from './auth.js';
import { registerMovement } from './movement.js';
import { registerChat } from './chat.js';

const roomName = (map) => `map:${map}`;

function leaveMap(socket, player) {
  if (!player.map) return;
  const room = roomName(player.map);
  socket.leave(room);
  socket.to(room).emit(EVENTS.PLAYER_LEFT, { id: player.id });
  player.map = null;
}

export function setupSockets(io) {
  io.use(socketAuth);

  io.on('connection', (socket) => {
    const user = socket.data.user;

    // One account, one avatar: if this account is already online, kick the old connection
    for (const old of players.values()) {
      if (old.userId === user.id) {
        const oldSocket = io.sockets.sockets.get(old.id);
        oldSocket?.emit(EVENTS.NOTICE, { text: 'You logged in somewhere else.' });
        oldSocket?.disconnect(true);
      }
    }

    const player = createPlayer(socket.id, user);
    console.log(`+ ${player.name} connected (${players.size} online)`);

    registerMovement(socket);
    registerChat(io, socket);
    registerRooms(io, socket);

    socket.on(EVENTS.MAP_JOIN, (data) => {
      if (!MAPS.includes(data?.map)) return;

      leaveMap(socket, player);
      player.map = data.map;
      placeAtSpawn(player);

      const room = roomName(player.map);
      socket.join(room);

      socket.emit(EVENTS.MAP_STATE, {
        you: publicInfo(player),
        players: playersInMap(player.map)
          .filter((p) => p.id !== player.id)
          .map(publicInfo),
      });

      socket.to(room).emit(EVENTS.PLAYER_JOINED, publicInfo(player));
    });

    socket.on('disconnect', () => {
      leaveRoom(io, socket);
      if (player.map) {
        io.to(roomName(player.map)).emit(EVENTS.PLAYER_LEFT, { id: player.id });
      }
      removePlayer(socket.id);
      console.log(`- ${player.name} left (${players.size} online)`);
    });
  });

  setInterval(() => {
    for (const map of MAPS) {
      const moved = playersInMap(map).filter((p) => p.dirty);
      if (moved.length === 0) continue;
      io.to(roomName(map)).emit(EVENTS.PLAYERS_UPDATE, moved.map(moveInfo));
      moved.forEach((p) => { p.dirty = false; });
    }
  }, BROADCAST_INTERVAL_MS);
}