import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import WindowPanel from '../components/ui/WindowPanel';
import { useAuthStore } from '../store/useAuthStore';

export default function Landing() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [maybe, setMaybe] = useState(false);

  return (
    <div className="page">
      <WindowPanel title="HELLO!!">
        <h1 className="logo">Mimori Isle</h1>
        <p className="tagline">A little island, a world of conversations.</p>
        <p className="ask">Are you here??</p>
        <div className="row">
          <button className="btn" onClick={() => navigate(user ? '/play' : '/auth')}>
            Yes! Let me in
          </button>
          <button className="btn secondary" onClick={() => setMaybe((m) => !m)}>
            Maybe...
          </button>
        </div>
        {maybe && (
          <p className="maybe">
            Mimori Isle is a cozy island where you meet people and play silly games that make
            speaking English feel easy. No lessons, just fun.
          </p>
        )}
      </WindowPanel>
    </div>
  );
}