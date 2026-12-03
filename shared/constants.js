import { PLAYER_SPEED } from './islandMap.js';

export const MAP_ISLAND = 'island';
export const MAPS = [MAP_ISLAND];

export const MOVE_SEND_INTERVAL_MS = 66;  // client sends ~15 times per second
export const BROADCAST_INTERVAL_MS = 100; // server sends ~10 times per second

// The server allows a little more than the real speed, to forgive lag
export const MAX_SPEED = PLAYER_SPEED * 1.25;
// A cap on how far someone can "catch up" after a hiccup (pixels)
export const MAX_MOVE_BUDGET = 60;

export const CHAT_MAX_LENGTH = 120;
export const CHAT_COOLDOWN_MS = 1000; // one message per second
export const BUBBLE_MS = 5000;        // how long a bubble stays up

export const GAMES = ['slides-from-hell'];
export const GAME_NAMES = { 'slides-from-hell': 'Slides from Hell' };

export const ROOM_CODE_LENGTH = 6;
export const ROOM_MIN_PLAYERS = 2;
export const ROOM_MAX_PLAYERS = 6;
export const ROOM_MAX_ROOMS = 50;           // safety cap for the whole server
export const ROOM_CREATE_COOLDOWN_MS = 2000;