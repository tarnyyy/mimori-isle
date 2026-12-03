import { randomUUID } from 'node:crypto';
import filter from 'leo-profanity';
import { EVENTS } from '@mimori/shared/events.js';
import { CHAT_MAX_LENGTH, CHAT_COOLDOWN_MS } from '@mimori/shared/constants.js';
import { players } from '../game/world.js';
import { roomManager } from '../game/RoomManager.js';

function cleanText(raw) {
  if (typeof raw !== 'string') return null;
  const text = raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/(\S{24})(?=\S)/g, '$1 ')
    .slice(0, CHAT_MAX_LENGTH);
  return text.length > 0 ? text : null;
}

export function registerChat(io, socket) {
  socket.on(EVENTS.CHAT_SEND, (data) => {
    const player = players.get(socket.id);
    if (!player) return;

    // The client only says WHICH KIND of chat. The server finds the real room.
    const scope = data?.scope === 'room' ? 'room' : 'map';

    let target;
    if (scope === 'room') {
      const code = roomManager.codeOf(player.id);
      if (!code) return; // not in a room, nothing to send to
      target = `room:${code}`;
    } else {
      if (!player.map) return;
      target = `map:${player.map}`;
    }

    const text = cleanText(data?.text);
    if (!text) return;

    const now = Date.now();
    if (now - (player.lastChatAt ?? 0) < CHAT_COOLDOWN_MS) {
      socket.emit(EVENTS.NOTICE, { text: 'Easy there, one message at a time!' });
      return;
    }
    player.lastChatAt = now;

    io.to(target).emit(EVENTS.CHAT_MESSAGE, {
      id: randomUUID(),
      playerId: player.id,
      name: player.name,
      text: filter.clean(text),
      scope,
      ts: now,
    });
  });
}