import { create } from 'zustand';
import { api, getToken, setToken } from '../services/api';

export const useAuthStore = create((set) => ({
  user: null,
  ready: false, // false until we've checked whether a saved token is still good

  async init() {
    if (!getToken()) return set({ ready: true });
    try {
      const { user } = await api.me();
      set({ user, ready: true });
    } catch (err) {
      if (err.status === 401) setToken(null); // token expired or invalid
      set({ user: null, ready: true });
    }
  },

  async register(body) {
    const { token, user } = await api.register(body);
    setToken(token);
    set({ user });
  },

  async login(body) {
    const { token, user } = await api.login(body);
    setToken(token);
    set({ user });
  },

  async saveAvatar(avatar) {
    const { user } = await api.saveAvatar(avatar);
    set({ user });
  },

  logout() {
    setToken(null);
    set({ user: null });
  },
}));