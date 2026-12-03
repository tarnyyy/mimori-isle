import Phaser from 'phaser';
import {
  ISLAND, BUILDINGS, TREES, FOUNTAIN, DOORS, PLAYER_SPEED, canWalk,
} from '@mimori/shared/islandMap.js';
import { EVENTS } from '@mimori/shared/events.js';
import { MAP_ISLAND, MOVE_SEND_INTERVAL_MS } from '@mimori/shared/constants.js';
import { eventBus } from '../eventBus';
import { socket } from '../../services/socket';
import { Avatar } from '../entities/Avatar';
import { RemotePlayers } from '../entities/RemotePlayers';

const ROOF = { games: 0x7bd88f, shell: 0xa9c8ff, cafe: 0xffb3d1 };
const LABEL_STYLE = { fontSize: '14px', color: '#33415c', fontFamily: 'monospace' };

export class IslandScene extends Phaser.Scene {
  constructor() {
    super('IslandScene');
  }

  create() {
    this.input.keyboard.disableGlobalCapture();

    this.drawGround();
    BUILDINGS.forEach((b) => this.drawBuilding(b));
    TREES.forEach((t) => this.drawTree(t));
    this.drawFountain();

     // The "false" turns off key capture, so the browser still lets you type these letters
    this.cursors = this.input.keyboard.addKeys(
        { up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT' },
        false
    );
    this.keys = this.input.keyboard.addKeys('W,A,S,D,E', false);
    this.nearDoor = null;

    this.player = null; // we appear once the server welcomes us
    this.remotes = new RemotePlayers(this);
    this.sendTimer = 0;
    this.wasMoving = false;

    this.setupNetwork();
    this.setupInputLock();
  }

  update(time, delta) {
    const dt = Math.min(delta, 50);

    this.remotes.update(time, dt);
    if (!this.player) return;

    const moving = this.movePlayer(dt);
    this.player.setMoving(moving);
    this.player.tick(time);

    this.sendMovement(dt, moving);
    this.checkDoors();
  }

  // ---------- networking ----------

  setupNetwork() {
    const join = () => socket.emit(EVENTS.MAP_JOIN, { map: MAP_ISLAND });

    const handlers = {
      connect: join,

      disconnect: () => {
        this.remotes.clear();
        this.destroyPlayer();
        this.emitCount();
      },

      [EVENTS.MAP_STATE]: ({ you, players }) => {
        this.remotes.clear();
        this.destroyPlayer();
        this.player = new Avatar(this, you);
        players.forEach((p) => this.remotes.add(p));
        eventBus.emit('player:you', { name: you.name });
        this.emitCount();
      },

      [EVENTS.PLAYER_JOINED]: (p) => {
        this.remotes.add(p);
        this.emitCount();
      },

      [EVENTS.PLAYER_LEFT]: ({ id }) => {
        this.remotes.remove(id);
        this.emitCount();
      },

      [EVENTS.PLAYERS_UPDATE]: (list) => this.remotes.applyUpdates(list),

      // The server said "no, you can't be there"
      [EVENTS.PLAYER_CORRECT]: ({ x, y }) => this.player?.setPosition(x, y),
      
      [EVENTS.CHAT_MESSAGE]: ({ playerId, text, scope }) => {
        if (scope !== 'map') return;
        const avatar =
          playerId === this.player?.id ? this.player : this.remotes.getAvatar(playerId);
        avatar?.showBubble(text);
       },
    };

    for (const [event, fn] of Object.entries(handlers)) socket.on(event, fn);

    // Remove the listeners when this scene goes away
    const cleanup = () => {
      for (const [event, fn] of Object.entries(handlers)) socket.off(event, fn);
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup);
    this.events.once(Phaser.Scenes.Events.DESTROY, cleanup);

    // If we're already connected, join now. Otherwise 'connect' will do it.
    if (socket.connected) join();
  }

    // While you're typing in the chat box, the game must ignore your keys
      // The game ignores your keys while you're typing in chat OR a window is open
  setupInputLock() {
    this.locks = { chat: false, modal: false };

    const apply = () => {
      const locked = this.locks.chat || this.locks.modal;
      this.input.keyboard.enabled = !locked;
      if (locked) this.input.keyboard.resetKeys();
    };
    const onChat = (value) => { this.locks.chat = value; apply(); };
    const onModal = (value) => { this.locks.modal = value; apply(); };

    eventBus.on('chat:focus', onChat);
    eventBus.on('ui:modal', onModal);

    const cleanup = () => {
      eventBus.off('chat:focus', onChat);
      eventBus.off('ui:modal', onModal);
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup);
    this.events.once(Phaser.Scenes.Events.DESTROY, cleanup);
  }

    sendMovement(delta, moving) {
        if (!socket.connected) return;

        this.sendTimer += delta;
        const justChanged = moving !== this.wasMoving;

        if (!moving && !justChanged) return; // standing still: send nothing
        if (!justChanged && this.sendTimer < MOVE_SEND_INTERVAL_MS) return;

        this.sendTimer = 0;
        this.wasMoving = moving;

        // "volatile" means it's fine to drop this message if the network is busy.
        // The final "I stopped" message is sent normally so it isn't lost.
        const channel = moving ? socket.volatile : socket;
        channel.emit(EVENTS.PLAYER_MOVE, {
        x: Math.round(this.player.x * 10) / 10,
        y: Math.round(this.player.y * 10) / 10,
        moving,
    });
  }

  emitCount() {
    eventBus.emit('players:count', this.remotes.size + (this.player ? 1 : 0));
  }

  destroyPlayer() {
    this.player?.destroy();
    this.player = null;
  }

  // ---------- movement ----------

  // Returns true if the player actually moved this frame
  movePlayer(delta) {
    const left = this.cursors.left.isDown || this.keys.A.isDown;
    const right = this.cursors.right.isDown || this.keys.D.isDown;
    const up = this.cursors.up.isDown || this.keys.W.isDown;
    const down = this.cursors.down.isDown || this.keys.S.isDown;

    let dx = (right ? 1 : 0) - (left ? 1 : 0);
    let dy = (down ? 1 : 0) - (up ? 1 : 0);
    if (dx === 0 && dy === 0) return false;

    const length = Math.hypot(dx, dy);
    const step = (PLAYER_SPEED * delta) / 1000;
    dx = (dx / length) * step;
    dy = (dy / length) * step;

    const oldX = this.player.x;
    const oldY = this.player.y;
    let newX = oldX;
    let newY = oldY;

    // Each axis separately, so you slide along walls
    if (canWalk(oldX + dx, oldY)) newX += dx;
    if (canWalk(newX, oldY + dy)) newY += dy;

    this.player.setPosition(newX, newY);
    return newX !== oldX || newY !== oldY;
  }

  checkDoors() {
    const near = DOORS.find(
      (d) => Phaser.Math.Distance.Between(this.player.x, this.player.y, d.x, d.y) < 50
    );

    if ((near?.id ?? null) !== (this.nearDoor?.id ?? null)) {
      this.nearDoor = near ?? null;
      eventBus.emit('door:near', near ? { id: near.id, label: near.label } : null);
    }

    if (this.nearDoor && Phaser.Input.Keyboard.JustDown(this.keys.E)) {
      eventBus.emit('door:enter', { id: this.nearDoor.id });
    }
  }

  // ---------- drawing (unchanged from session 2) ----------

  drawGround() {
    const g = this.add.graphics().setDepth(0);
    g.fillStyle(0xf6e7b4);
    g.fillEllipse(ISLAND.cx, ISLAND.cy, ISLAND.rx * 2 + 24, ISLAND.ry * 2 + 24);
    g.fillStyle(0x9be37a);
    g.fillEllipse(ISLAND.cx, ISLAND.cy, ISLAND.rx * 2, ISLAND.ry * 2);
    g.fillStyle(0xe9dcc3);
    g.fillEllipse(FOUNTAIN.x, FOUNTAIN.y - 4, 300, 150);
  }

  drawBuilding(b) {
    const g = this.add.graphics();
    const top = b.y - b.height;
    g.fillStyle(0xffffff); g.fillRect(b.x, top, b.w, b.height + b.h);
    g.fillStyle(ROOF[b.id]); g.fillRect(b.x - 6, top - 14, b.w + 12, 24);
    g.fillStyle(0x8a6d4b); g.fillRect(b.x + b.w / 2 - 10, b.y + b.h - 28, 20, 28);
    g.setDepth(b.y + b.h);

    this.add.text(b.x + b.w / 2, top - 30, b.label, LABEL_STYLE)
      .setOrigin(0.5)
      .setDepth(b.y + b.h + 1);
  }

  drawTree(t) {
    const g = this.add.graphics();
    g.fillStyle(0x8a6d4b); g.fillRect(t.x - 4, t.y - 16, 8, 16);
    g.fillStyle(0x4fb36b); g.fillCircle(t.x, t.y - 34, 24);
    g.setDepth(t.y);
  }

  drawFountain() {
    const f = FOUNTAIN;
    const g = this.add.graphics();
    g.fillStyle(0xcfd8e3); g.fillEllipse(f.x, f.y - 12, 84, 40);
    g.fillStyle(0x7fd3f7); g.fillEllipse(f.x, f.y - 14, 66, 26);
    g.fillStyle(0xcfd8e3); g.fillRect(f.x - 5, f.y - 44, 10, 30);
    g.fillStyle(0xffe066); g.fillCircle(f.x, f.y - 48, 7);
    g.setDepth(f.y);
  }
}