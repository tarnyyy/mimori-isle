import { io } from 'socket.io-client';
import { getToken } from './api';

export const socket = io({
  autoConnect: false,
  auth: (cb) => cb({ token: getToken() }),
});

export const connectSocket = () => {
  if (!socket.connected) socket.connect();
};

export const disconnectSocket = () => socket.disconnect();

// Send an event and wait for the server's { ok, ... } reply
export function emitAck(event, payload = null, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    if (!socket.connected) {
      reject(new Error("You're not connected to the island right now."));
      return;
    }
    socket.timeout(timeoutMs).emit(event, payload, (err, res) => {
      if (err) return reject(new Error('The island took too long to answer. Try again!'));
      if (!res?.ok) return reject(new Error(res?.error || 'Something went wrong.'));
      resolve(res);
    });
  });
}