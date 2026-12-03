import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import WindowPanel from '../components/ui/WindowPanel';
import AvatarPreview from '../components/AvatarPreview';
import { useAuthStore } from '../store/useAuthStore';
import {
  SKIN_COLORS, HAIR_COLORS, OUTFIT_COLORS,
  HAIR_STYLE_NAMES, OUTFIT_NAMES, randomAvatar, toCssColor,
} from '@mimori/shared/avatar.js';

function Swatches({ colors, value, onPick }) {
  return (
    <div className="swatches">
      {colors.map((color, i) => (
        <button
          key={i}
          type="button"
          className={i === value ? 'swatch selected' : 'swatch'}
          style={{ background: toCssColor(color) }}
          onClick={() => onPick(i)}
          aria-label={`Color ${i + 1}`}
        />
      ))}
    </div>
  );
}

function Stepper({ names, value, onChange }) {
  const count = names.length;
  return (
    <div className="stepper">
      <button type="button" className="btn small" onClick={() => onChange((value + count - 1) % count)}>
        &lt;
      </button>
      <span>{names[value]}</span>
      <button type="button" className="btn small" onClick={() => onChange((value + 1) % count)}>
        &gt;
      </button>
    </div>
  );
}

export default function AvatarCreator() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const saveAvatar = useAuthStore((s) => s.saveAvatar);

  const [avatar, setAvatar] = useState(() => user?.avatar ?? randomAvatar());
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (key, value) => setAvatar((a) => ({ ...a, [key]: value }));

  const save = async () => {
    setError('');
    setBusy(true);
    try {
      await saveAvatar(avatar);
      navigate('/play');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <WindowPanel title="Make your islander" className="wide-window">
        <div className="creator">
          <div className="preview">
            <AvatarPreview avatar={avatar} />
          </div>

          <div className="options">
            <div className="option"><b>Skin</b>
              <Swatches colors={SKIN_COLORS} value={avatar.skin} onPick={(v) => update('skin', v)} />
            </div>
            <div className="option"><b>Hair style</b>
              <Stepper names={HAIR_STYLE_NAMES} value={avatar.hairStyle} onChange={(v) => update('hairStyle', v)} />
            </div>
            <div className="option"><b>Hair color</b>
              <Swatches colors={HAIR_COLORS} value={avatar.hairColor} onPick={(v) => update('hairColor', v)} />
            </div>
            <div className="option"><b>Outfit</b>
              <Stepper names={OUTFIT_NAMES} value={avatar.outfit} onChange={(v) => update('outfit', v)} />
            </div>
            <div className="option"><b>Outfit color</b>
              <Swatches colors={OUTFIT_COLORS} value={avatar.outfitColor} onPick={(v) => update('outfitColor', v)} />
            </div>
          </div>
        </div>

        {error && <div className="error">{error}</div>}

        <div className="row">
          <button type="button" className="btn secondary" onClick={() => setAvatar(randomAvatar())}>
            Randomize
          </button>
          <button type="button" className="btn" onClick={save} disabled={busy}>
            {busy ? 'Saving...' : 'Enter the island!'}
          </button>
        </div>
        {user?.avatar && (
          <p className="maybe">
            <button type="button" className="link" onClick={() => navigate('/play')}>
              Back to the island
            </button>
          </p>
        )}
      </WindowPanel>
    </div>
  );
}