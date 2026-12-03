import { useEffect, useRef, useState } from 'react';
import { socket } from '../services/socket';
import { eventBus } from '../game/eventBus';
import { EVENTS } from '@mimori/shared/events.js';
import { CHAT_MAX_LENGTH } from '@mimori/shared/constants.js';

const MAX_LINES = 50;
const newKey = () => `${Date.now()}-${Math.random()}`;

export default function ChatBox({ paused = false }) {
  const [lines, setLines] = useState([]);
  const [text, setText] = useState('');
  const [online, setOnline] = useState(socket.connected);
  const inputRef = useRef(null);
  const logRef = useRef(null);

  // Listen to the socket
  useEffect(() => {
    const addLine = (line) =>
      setLines((old) => [...old.slice(-(MAX_LINES - 1)), line]);

    const onMessage = (msg) => {
      if (msg.scope !== 'map') return; // room chat belongs to the room window
      addLine({ key: msg.id, name: msg.name, text: msg.text, mine: msg.playerId === socket.id });
    };
    const onNotice = (msg) => addLine({ key: newKey(), system: true, text: msg.text });
    const onConnect = () => setOnline(true);
    const onDisconnect = () => setOnline(false);

    socket.on(EVENTS.CHAT_MESSAGE, onMessage);
    socket.on(EVENTS.NOTICE, onNotice);
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    return () => {
      socket.off(EVENTS.CHAT_MESSAGE, onMessage);
      socket.off(EVENTS.NOTICE, onNotice);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
    };
  }, []);

  // Pressing Enter anywhere jumps into the chat box
  useEffect(() => {
    if (paused) return undefined;
    const onKey = (e) => {
      if (e.key === 'Enter' && document.activeElement !== inputRef.current) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Keep the newest line in view
  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [lines]);

  const send = () => {
    const clean = text.trim();
    if (clean && socket.connected) socket.emit(EVENTS.CHAT_SEND, { text: clean });
    setText('');
    inputRef.current?.blur(); // hand the keyboard back to the game
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter') send();
    if (e.key === 'Escape') inputRef.current?.blur();
  };

  return (
    <div className={paused ? 'chat hidden' : 'chat'}>
      <div className="chat-log" ref={logRef}>
        {lines.map((l) => (
          <div key={l.key} className={l.system ? 'line system' : l.mine ? 'line mine' : 'line'}>
            {!l.system && <b>{l.name}: </b>}
            {l.text}
          </div>
        ))}
      </div>
      <div className="chat-input">
        <input
          ref={inputRef}
          value={text}
          maxLength={CHAT_MAX_LENGTH}
          placeholder={online ? 'Press Enter to chat...' : 'Reconnecting...'}
          disabled={!online}
          autoComplete="off"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          onFocus={() => eventBus.emit('chat:focus', true)}
          onBlur={() => eventBus.emit('chat:focus', false)}
        />
        <button onClick={send} disabled={!online}>Send</button>
      </div>
    </div>
  );
}