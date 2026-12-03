import { useEffect, useRef, useState } from 'react';
import WindowPanel from './ui/WindowPanel';
import AvatarPreview from './AvatarPreview';
import { socket } from '../services/socket';
import { EVENTS } from '@mimori/shared/events.js';
import { CHAT_MAX_LENGTH, GAME_NAMES, ROOM_MIN_PLAYERS } from '@mimori/shared/constants.js';
import { useRoomStore } from '../store/useRoomStore';

export default function RoomPanel({ onNotice }) {
  const room = useRoomStore((s) => s.room);
  const messages = useRoomStore((s) => s.messages);
  const leaveRoom = useRoomStore((s) => s.leaveRoom);

  const [text, setText] = useState('');
  const [copied, setCopied] = useState(false);
  const logRef = useRef(null);

  const amHost = room.hostId === socket.id;
  const enoughPlayers = room.players.length >= ROOM_MIN_PLAYERS;

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [messages]);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      onNotice('Select the code and press Ctrl+C to copy it.');
    }
  };

  const send = () => {
    const clean = text.trim();
    if (clean && socket.connected) socket.emit(EVENTS.CHAT_SEND, { text: clean, scope: 'room' });
    setText('');
  };

  return (
    <WindowPanel title={room.name} className="wide-window">
      <div className="code-badge">
        <span>Room code</span>
        <strong>{room.code}</strong>
        <button type="button" className="btn small secondary" onClick={copyCode}>
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
      <p className="maybe" style={{ marginTop: 0 }}>
        {GAME_NAMES[room.game]} &middot; {room.visibility} &middot; {room.players.length} / {room.maxPlayers} players
      </p>

      <div className="players">
        {room.players.map((p) => (
          <div className="player-card" key={p.id}>
            <AvatarPreview avatar={p.avatar} scale={3} />
            <span>{p.name}</span>
            {p.id === room.hostId && <em>HOST</em>}
          </div>
        ))}
      </div>

      <div className="chat room-chat">
        <div className="chat-log" ref={logRef}>
          {messages.length === 0 && <div className="line system">Say hi to your room!</div>}
          {messages.map((m) => (
            <div key={m.id} className={m.playerId === socket.id ? 'line mine' : 'line'}>
              <b>{m.name}: </b>{m.text}
            </div>
          ))}
        </div>
        <div className="chat-input">
          <input
            value={text}
            maxLength={CHAT_MAX_LENGTH}
            placeholder="Type a message..."
            autoComplete="off"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') send(); }}
          />
          <button type="button" onClick={send}>Send</button>
        </div>
      </div>

      <div className="row" style={{ marginTop: 14 }}>
        <button type="button" className="btn secondary" onClick={leaveRoom}>Leave room</button>
        {amHost && (
          <button
            type="button"
            className="btn"
            disabled={!enoughPlayers}
            onClick={() => onNotice('Slides from Hell arrives in the next session!')}
          >
            {enoughPlayers ? 'Start game' : 'Waiting for a friend...'}
          </button>
        )}
      </div>
    </WindowPanel>
  );
}