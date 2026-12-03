import { useEffect, useState } from 'react';
import WindowPanel from './ui/WindowPanel';
import { useRoomStore } from '../store/useRoomStore';
import {
  GAME_NAMES, ROOM_CODE_LENGTH, ROOM_MIN_PLAYERS, ROOM_MAX_PLAYERS,
} from '@mimori/shared/constants.js';

export default function GamesHouseLobby() {
  const rooms = useRoomStore((s) => s.rooms);
  const refreshRooms = useRoomStore((s) => s.refreshRooms);
  const createRoom = useRoomStore((s) => s.createRoom);
  const joinRoom = useRoomStore((s) => s.joinRoom);
  const closeLobby = useRoomStore((s) => s.closeLobby);

  const [tab, setTab] = useState('open');
  const [visibility, setVisibility] = useState('public');
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Keep the list fresh while the "Open rooms" tab is showing
  useEffect(() => {
    if (tab !== 'open') return undefined;
    let alive = true;
    const load = () => refreshRooms().catch((err) => alive && setError(err.message));
    load();
    const timer = setInterval(load, 3000);
    return () => { alive = false; clearInterval(timer); };
  }, [tab, refreshRooms]);

  // Escape closes the window
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') closeLobby(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closeLobby]);

  const changeTab = (next) => { setError(''); setTab(next); };

  // Runs a store action and shows any error; success switches to the room panel by itself
  const run = async (action) => {
    setError('');
    setBusy(true);
    try {
      await action();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <WindowPanel title="Games House" className="wide-window">
      <div className="tabs">
        <button type="button" className={tab === 'open' ? 'btn' : 'btn secondary'} onClick={() => changeTab('open')}>Open rooms</button>
        <button type="button" className={tab === 'create' ? 'btn' : 'btn secondary'} onClick={() => changeTab('create')}>Create</button>
        <button type="button" className={tab === 'join' ? 'btn' : 'btn secondary'} onClick={() => changeTab('join')}>Join code</button>
      </div>

      {tab === 'open' && (
        <div className="room-list">
          {rooms.length === 0 && <p className="maybe">No open rooms right now. Make one!</p>}
          {rooms.map((r) => (
            <div className="room-row" key={r.code}>
              <div>
                <b>{r.name}</b>
                <small>{GAME_NAMES[r.game]}</small>
              </div>
              <span>{r.count} / {r.maxPlayers}</span>
              <button
                type="button"
                className="btn small"
                disabled={busy || r.count >= r.maxPlayers}
                onClick={() => run(() => joinRoom(r.code))}
              >
                {r.count >= r.maxPlayers ? 'Full' : 'Join'}
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'create' && (
        <div>
          <label className="field">
            Game
            <select disabled><option>{GAME_NAMES['slides-from-hell']}</option></select>
          </label>

          <div className="field">
            Who can join?
            <div className="tabs">
              <button type="button" className={visibility === 'public' ? 'btn' : 'btn secondary'} onClick={() => setVisibility('public')}>Public</button>
              <button type="button" className={visibility === 'private' ? 'btn' : 'btn secondary'} onClick={() => setVisibility('private')}>Private</button>
            </div>
            <small>
              {visibility === 'public'
                ? 'Shows up in the Open rooms list.'
                : 'Only people with your code can join.'}
            </small>
          </div>

          <div className="field">
            Max players
            <div className="stepper">
              <button type="button" className="btn small" disabled={maxPlayers <= ROOM_MIN_PLAYERS} onClick={() => setMaxPlayers((n) => n - 1)}>-</button>
              <span>{maxPlayers}</span>
              <button type="button" className="btn small" disabled={maxPlayers >= ROOM_MAX_PLAYERS} onClick={() => setMaxPlayers((n) => n + 1)}>+</button>
            </div>
          </div>

          <button
            type="button"
            className="btn wide"
            disabled={busy}
            onClick={() => run(() => createRoom({ game: 'slides-from-hell', visibility, maxPlayers }))}
          >
            {busy ? 'Creating...' : 'Create room'}
          </button>
        </div>
      )}

      {tab === 'join' && (
        <form onSubmit={(e) => { e.preventDefault(); run(() => joinRoom(code)); }}>
          <label className="field">
            Room code
            <input
              className="code-input"
              value={code}
              maxLength={ROOM_CODE_LENGTH}
              placeholder="ABC123"
              autoFocus
              autoComplete="off"
              onChange={(e) => setCode(e.target.value.toUpperCase())}
            />
          </label>
          <button className="btn wide" disabled={busy || code.trim().length < ROOM_CODE_LENGTH}>
            {busy ? 'Joining...' : 'Join'}
          </button>
        </form>
      )}

      {error && <div className="error" style={{ marginTop: 12 }}>{error}</div>}

      <p className="maybe">
        <button type="button" className="link" onClick={closeLobby}>Back to the island</button>
      </p>
    </WindowPanel>
  );
}