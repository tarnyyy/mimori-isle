import { useEffect, useRef } from 'react';
import { AVATAR_SIZE, getAvatarRects, toCssColor } from '@mimori/shared/avatar.js';

export default function AvatarPreview({ avatar, scale = 6 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const ctx = canvasRef.current.getContext('2d');
    ctx.clearRect(0, 0, AVATAR_SIZE.w, AVATAR_SIZE.h);
    for (const r of getAvatarRects(avatar)) {
      ctx.fillStyle = toCssColor(r.color);
      ctx.fillRect(r.x, r.y, r.w, r.h);
    }
  }, [avatar]);

  return (
    <canvas
      ref={canvasRef}
      className="avatar-canvas"
      width={AVATAR_SIZE.w}
      height={AVATAR_SIZE.h}
      style={{ width: AVATAR_SIZE.w * scale, height: AVATAR_SIZE.h * scale }}
    />
  );
}