import { useEffect, useState } from 'react';
import { socket } from './services/socket';
import { eventBus } from './game/eventBus';
import GameCanvas from './components/GameCanvas';

export default function App() {
  const [status, setStatus] = useState('connecting...');
  const [nearDoor, setNearDoor] = useState(null);

  useEffect(() => {
    const onConnect = () => setStatus('connected');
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

  useEffect(() => {
    const onEnter = ({ id }) => console.log('enter door:', id);

    eventBus.on('door:near', setNearDoor);
    eventBus.on('door:enter', onEnter);
    return () => {
      eventBus.off('door:near', setNearDoor);
      eventBus.off('door:enter', onEnter);
    };
  }, []);

  return (
    <div className="stage">
      <GameCanvas />
      <div className="hud-top">Mimori Isle &middot; {status}</div>
      {nearDoor && <div className="hint">Press E to enter {nearDoor.label}</div>}
    </div>
  );
}