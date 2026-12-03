import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { socket, connectSocket, disconnectSocket } from '../services/socket';
import { eventBus } from '../game/eventBus';
import { useAuthStore } from '../store/useAuthStore';
import GameCanvas from '../components/GameCanvas';
import ChatBox from '../components/ChatBox';

export default function Play() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const [status, setStatus] = useState('connecting...');
  const [nearDoor, setNearDoor] = useState(null);
  const [count, setCount] = useState(0);

  useEffect(() => {
    const onConnect = () => setStatus('connected');
    const onDisconnect = (reason) =>
      setStatus(reason === 'io server disconnect' ? 'logged in somewhere else' : 'disconnected');
    const onError = (err) => {
      if (err.message === 'AUTH_REQUIRED') logout(); // the route guard sends us to /auth
      else if (err.message === 'NO_AVATAR') navigate('/avatar');
      else setStatus('reconnecting...');
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onError);
    connectSocket();

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onError);
      disconnectSocket();
    };
  }, [logout, navigate]);

  useEffect(() => {
    const onEnter = ({ id }) => console.log('enter door:', id);

    eventBus.on('door:near', setNearDoor);
    eventBus.on('door:enter', onEnter);
    eventBus.on('players:count', setCount);
    return () => {
      eventBus.off('door:near', setNearDoor);
      eventBus.off('door:enter', onEnter);
      eventBus.off('players:count', setCount);
    };
  }, []);

  return (
    <div className="stage">
      <GameCanvas />
      <div className="hud-top">
        <span>
          {user.username} &middot; {status} &middot; {count} online
        </span>
        <button onClick={() => navigate('/avatar')}>Edit avatar</button>
        <button onClick={() => { logout(); navigate('/'); }}>Log out</button>
      </div>
      {nearDoor && <div className="hint">Press E to enter {nearDoor.label}</div>}
      <ChatBox />
    </div>
  );
}