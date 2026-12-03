import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { socket, connectSocket, disconnectSocket } from '../services/socket';
import { EVENTS } from '@mimori/shared/events.js';
import { eventBus } from '../game/eventBus';
import { useAuthStore } from '../store/useAuthStore';
import { useRoomStore } from '../store/useRoomStore';
import GameCanvas from '../components/GameCanvas';
import ChatBox from '../components/ChatBox';
import GamesHouseLobby from '../components/GamesHouseLobby';
import RoomPanel from '../components/RoomPanel';

export default function Play() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const room = useRoomStore((s) => s.room);
  const lobbyOpen = useRoomStore((s) => s.lobbyOpen);
  const openLobby = useRoomStore((s) => s.openLobby);

  const [status, setStatus] = useState('connecting...');
  const [nearDoor, setNearDoor] = useState(null);
  const [count, setCount] = useState(0);
  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);

  const showToast = useCallback((text) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 3000);
  }, []);

  // Socket connection and room events
  useEffect(() => {
    const rooms = useRoomStore.getState;

    const onConnect = () => { rooms().reset(); setStatus('connected'); };
    const onDisconnect = (reason) => {
      rooms().reset(); // the server forgets our room when we disconnect
      setStatus(reason === 'io server disconnect' ? 'logged in somewhere else' : 'disconnected');
    };
    const onError = (err) => {
      if (err.message === 'AUTH_REQUIRED') logout();
      else if (err.message === 'NO_AVATAR') navigate('/avatar');
      else setStatus('reconnecting...');
    };
    const onRoomUpdate = (updated) => rooms().setRoom(updated);
    const onChat = (msg) => { if (msg.scope === 'room') rooms().addMessage(msg); };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onError);
    socket.on(EVENTS.ROOM_UPDATE, onRoomUpdate);
    socket.on(EVENTS.CHAT_MESSAGE, onChat);
    connectSocket();

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onError);
      socket.off(EVENTS.ROOM_UPDATE, onRoomUpdate);
      socket.off(EVENTS.CHAT_MESSAGE, onChat);
      disconnectSocket();
      rooms().reset();
    };
  }, [logout, navigate]);

  // Events coming up from the Phaser world
  useEffect(() => {
    const onEnter = ({ id }) => {
      if (id === 'games') openLobby();
      else showToast(id === 'cafe' ? 'The Cozy Cafe opens soon!' : 'Shell Hall opens soon!');
    };

    eventBus.on('door:near', setNearDoor);
    eventBus.on('door:enter', onEnter);
    eventBus.on('players:count', setCount);
    return () => {
      eventBus.off('door:near', setNearDoor);
      eventBus.off('door:enter', onEnter);
      eventBus.off('players:count', setCount);
    };
  }, [openLobby, showToast]);

  // While a window is open, the game stops listening to the keyboard
  const panelOpen = lobbyOpen || Boolean(room);
  useEffect(() => {
    eventBus.emit('ui:modal', panelOpen);
  }, [panelOpen]);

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

      {nearDoor && !panelOpen && <div className="hint">Press E to enter {nearDoor.label}</div>}
      <ChatBox paused={panelOpen} />

      {panelOpen && (
        <div className="overlay">
          {room ? <RoomPanel onNotice={showToast} /> : <GamesHouseLobby />}
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}