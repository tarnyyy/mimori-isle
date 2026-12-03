import { create } from 'zustand';
import { EVENTS } from '@mimori/shared/events.js';
import { emitAck } from '../services/socket';

const MAX_MESSAGES = 50;

export const useRoomStore = create((set) => ({
  lobbyOpen: false,
  rooms: [],      // public rooms for the lobby list
  room: null,     // the room I'm in (null = none)
  messages: [],   // room chat

  openLobby: () => set({ lobbyOpen: true }),
  closeLobby: () => set({ lobbyOpen: false }),

  async refreshRooms() {
    const { rooms } = await emitAck(EVENTS.ROOM_LIST);
    set({ rooms });
  },

  async createRoom(options) {
    const { room } = await emitAck(EVENTS.ROOM_CREATE, options);
    set({ room, messages: [] });
  },

  async joinRoom(code) {
    const { room } = await emitAck(EVENTS.ROOM_JOIN, { code });
    set({ room, messages: [] });
  },

  async leaveRoom() {
    try {
      await emitAck(EVENTS.ROOM_LEAVE);
    } catch {
      /* if we're offline the server has already forgotten us */
    }
    set({ room: null, messages: [] });
  },

  setRoom: (room) => set({ room }),
  addMessage: (msg) => set((s) => ({ messages: [...s.messages.slice(-(MAX_MESSAGES - 1)), msg] })),
  reset: () => set({ lobbyOpen: false, rooms: [], room: null, messages: [] }),
}));