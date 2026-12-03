import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/useAuthStore';
import Landing from './pages/Landing';
import Auth from './pages/Auth';
import AvatarCreator from './pages/AvatarCreator';
import Play from './pages/Play';

// Keeps logged-out players away from private pages
function Guard({ needAvatar = false, children }) {
  const user = useAuthStore((s) => s.user);
  const ready = useAuthStore((s) => s.ready);

  if (!ready) return <div className="page"><p className="loading">Loading the island...</p></div>;
  if (!user) return <Navigate to="/auth" replace />;
  if (needAvatar && !user.avatar) return <Navigate to="/avatar" replace />;
  return children;
}

export default function App() {
  const init = useAuthStore((s) => s.init);
  useEffect(() => { init(); }, [init]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/avatar" element={<Guard><AvatarCreator /></Guard>} />
        <Route path="/play" element={<Guard needAvatar><Play /></Guard>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}