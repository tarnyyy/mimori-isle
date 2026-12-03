import { useEffect, useState } from 'react';
import { socket } from './services/socket';
import { EVENTS } from '@mimori/shared/events.js';

export default function App() {
  const [status, setStatus] = useState('connecting...');
  const [reply, setReply] = useState('');

  useEffect(() => {
    const onConnect = () => {
      setStatus('connected');
      socket.emit(EVENTS.HELLO, 'Mimori', (msg) => setReply(msg));
    };
    const onDisconnect = () => setStatus('disconnected');

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.connect();

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.disconnect();
    };
  }, []);

  return (
    <div style={{ padding: 24 }}>
      <h1>Mimori Isle</h1>
      <p>Status: {status}</p>
      <p>{reply}</p>
    </div>
  );
}