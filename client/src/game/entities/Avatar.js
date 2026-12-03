import { BUBBLE_MS } from '@mimori/shared/constants.js';
import { AVATAR_SIZE, avatarKey, getAvatarRects } from '@mimori/shared/avatar.js';

const NAME_STYLE = {
  fontSize: '12px',
  color: '#33415c',
  fontFamily: 'monospace',
  backgroundColor: 'rgba(255,255,255,0.7)',
  padding: { x: 4, y: 1 },
};

const BUBBLE_STYLE = {
  fontSize: '13px',
  color: '#33415c',
  fontFamily: 'sans-serif',
  align: 'center',
  wordWrap: { width: 160, useAdvancedWrap: true },
};

// Build a texture from the avatar's rectangles, once per unique look
function ensureTexture(scene, avatar) {
  const key = avatarKey(avatar);
  if (scene.textures.exists(key)) return key;

  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  for (const r of getAvatarRects(avatar)) {
    g.fillStyle(r.color);
    g.fillRect(r.x, r.y, r.w, r.h);
  }
  g.generateTexture(key, AVATAR_SIZE.w, AVATAR_SIZE.h);
  g.destroy();
  return key;
}

export class Avatar {
  constructor(scene, { id, name, avatar, x, y }) {
    this.scene = scene;
    this.id = id;
    this.x = x;
    this.y = y;
    this.moving = false;
    this.bubble = null;
    this.bubbleTimer = null;

    this.sprite = scene.add.image(x, y, ensureTexture(scene, avatar)).setOrigin(0.5, 1);
    this.shadow = scene.add.ellipse(x, y - 2, 22, 8, 0x000000, 0.2);
    this.label = scene.add.text(x, y - 44, name, NAME_STYLE).setOrigin(0.5, 1);
    this.setPosition(x, y);
  }

  setMoving(moving) {
    this.moving = moving;
  }

  setPosition(x, y) {
    this.x = x;
    this.y = y;
    this.sprite.setPosition(x, y).setDepth(y);
    this.shadow.setPosition(x, y - 2).setDepth(y - 0.5);
    this.label.setPosition(x, y - 44).setDepth(y + 0.1);
    if (this.bubble) this.bubble.setPosition(x, y - 64).setDepth(10000 + y);
  }

  tick(time) {
    const bob = this.moving ? Math.abs(Math.sin(time / 90)) * 3 : 0;
    this.sprite.y = this.y - bob;
  }

  showBubble(text) {
    this.clearBubble();

    const label = this.scene.add.text(0, -8, text, BUBBLE_STYLE).setOrigin(0.5, 1);
    const w = label.width;
    const h = label.height;

    const bg = this.scene.add.graphics();
    bg.fillStyle(0xffffff, 0.95);
    bg.lineStyle(2, 0x33415c, 1);
    bg.fillRoundedRect(-w / 2 - 8, -h - 16, w + 16, h + 16, 8);
    bg.strokeRoundedRect(-w / 2 - 8, -h - 16, w + 16, h + 16, 8);
    bg.fillTriangle(-6, 0, 6, 0, 0, 8);

    this.bubble = this.scene.add.container(this.x, this.y - 64, [bg, label]);
    this.bubble.setDepth(10000 + this.y);

    this.bubbleTimer = this.scene.time.delayedCall(BUBBLE_MS, () => this.fadeBubble());
  }

  fadeBubble() {
    if (!this.bubble) return;
    const bubble = this.bubble;
    this.bubble = null;
    this.scene.tweens.add({
      targets: bubble,
      alpha: 0,
      duration: 300,
      onComplete: () => bubble.destroy(),
    });
  }

  clearBubble() {
    this.bubbleTimer?.remove();
    this.bubbleTimer = null;
    this.bubble?.destroy();
    this.bubble = null;
  }

  destroy() {
    this.clearBubble();
    this.sprite.destroy();
    this.shadow.destroy();
    this.label.destroy();
  }
}