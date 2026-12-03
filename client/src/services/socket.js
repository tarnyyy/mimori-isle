import { io } from 'socket.io-client';
import { getToken } from './api';

// "auth" is a function, so every (re)connect sends the current token
export const socket = io({
  autoConnect: false,
  auth: (cb) => cb({ token: getToken() }),
});

export const connectSocket = () => {
  if (!socket.connected) socket.connect();
};

export const disconnectSocket = () => socket.disconnect();