import { randomUUID } from 'node:crypto';
import filter from 'leo-profanity';
import { EVENTS } from '@mimori/shared/events.js';
import { CHAT_MAX_LENGTH, CHAT_COOLDOWN_MS } from '@mimori/shared/constants.js';
import { players } from '../game/world.js';

// Turn whatever the client sent into tidy text, or null if it's unusable
function cleanText(raw) {
  if (typeof raw !== 'string') return null;
  const text = raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')  // control characters
    .replace(/\s+/g, ' ')                     // collapse spaces and newlines
    .trim()
    .replace(/(\S{24})(?=\S)/g, '$1 ')        // break up giant "words" so bubbles don't stretch
    .slice(0, CHAT_MAX_LENGTH);
  return text.length > 0 ? text : null;
}

export function registerChat(io, socket) {
  socket.on(EVENTS.CHAT_SEND, (data) => {
    const player = players.get(socket.id);
    if (!player || !player.map) return;

    const text = cleanText(data?.text);
    if (!text) return;

    // Rate limit: one message per cooldown
    const now = Date.now();
    if (now - (player.lastChatAt ?? 0) < CHAT_COOLDOWN_MS) {
      socket.emit(EVENTS.NOTICE, { text: 'Easy there, one message at a time!' });
      return;
    }
    player.lastChatAt = now;

    // The server picks the room from where the player actually is
    io.to(`map:${player.map}`).emit(EVENTS.CHAT_MESSAGE, {
      id: randomUUID(),
      playerId: player.id,
      name: player.name,
      text: filter.clean(text),
      ts: now,
    });
  });
}