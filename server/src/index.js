import http from 'node:http';
import express from 'express';
import { Server } from 'socket.io';
import { EVENTS } from '@mimori/shared/events.js';

const app = express();
app.get('/api/health', (req, res) => res.json({ ok: true }));

const server = http.createServer(app);
const io = new Server(server);

io.on('connection', (socket) => {
  console.log('connected:', socket.id);

  socket.on(EVENTS.HELLO, (name, ack) => {
    ack(`Hello ${name}, from the island server!`);
  });

  socket.on('disconnect', () => console.log('left:', socket.id));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server on http://localhost:${PORT}`));