import { Avatar } from './Avatar';

const SMOOTH_MS = 100;      // how quickly avatars catch up to their target
const SNAP_DISTANCE = 150;  // farther than this = teleport, don't slide

export class RemotePlayers {
  constructor(scene) {
    this.scene = scene;
    this.entries = new Map(); // id -> { avatar, targetX, targetY }
  }

  get size() {
    return this.entries.size;
  }

  getAvatar(id) {
    return this.entries.get(id)?.avatar;
  }

  add(info) {
    if (this.entries.has(info.id)) return;
    const avatar = new Avatar(this.scene, info);
    avatar.setMoving(info.moving);
    this.entries.set(info.id, { avatar, targetX: info.x, targetY: info.y });
  }

  remove(id) {
    const entry = this.entries.get(id);
    if (!entry) return;
    entry.avatar.destroy();
    this.entries.delete(id);
  }

  clear() {
    for (const entry of this.entries.values()) entry.avatar.destroy();
    this.entries.clear();
  }

  // Called when the server sends a batch of new positions
  applyUpdates(list) {
    for (const u of list) {
      const entry = this.entries.get(u.id);
      if (!entry) continue; // that's us, or someone we don't know
      entry.targetX = u.x;
      entry.targetY = u.y;
      entry.avatar.setMoving(u.moving);
    }
  }

  // Called every frame: slide each avatar toward where the server says it is
  update(time, delta) {
    const alpha = 1 - Math.exp(-delta / SMOOTH_MS);
    for (const entry of this.entries.values()) {
      const { avatar, targetX, targetY } = entry;
      const distance = Math.hypot(targetX - avatar.x, targetY - avatar.y);

      if (distance > SNAP_DISTANCE) {
        avatar.setPosition(targetX, targetY);
      } else if (distance > 0.1) {
        avatar.setPosition(
          avatar.x + (targetX - avatar.x) * alpha,
          avatar.y + (targetY - avatar.y) * alpha
        );
      }
      avatar.tick(time);
    }
  }
}