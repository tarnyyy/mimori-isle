import Phaser from 'phaser';
import {
  ISLAND, BUILDINGS, TREES, FOUNTAIN, DOORS, SPAWN, PLAYER_SPEED, canWalk,
} from '@mimori/shared/islandMap.js';
import { eventBus } from '../eventBus';

const ROOF = { games: 0x7bd88f, shell: 0xa9c8ff, cafe: 0xffb3d1 };
const LABEL_STYLE = { fontSize: '14px', color: '#33415c', fontFamily: 'monospace' };

export class IslandScene extends Phaser.Scene {
  constructor() {
    super('IslandScene');
  }

  create() {
    // Let normal typing work in page inputs later (chat)
    this.input.keyboard.disableGlobalCapture();

    this.drawGround();
    BUILDINGS.forEach((b) => this.drawBuilding(b));
    TREES.forEach((t) => this.drawTree(t));
    this.drawFountain();
    this.createPlayer();

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys('W,A,S,D,E');
    this.nearDoor = null;
  }

  update(time, delta) {
    this.movePlayer(Math.min(delta, 50));

    // Depth sorting: the lower you are on screen, the more "in front" you are
    this.player.setDepth(this.player.y);
    this.shadow.setPosition(this.player.x, this.player.y - 2).setDepth(this.player.y - 0.5);

    this.checkDoors();
  }

  movePlayer(delta) {
    const left = this.cursors.left.isDown || this.keys.A.isDown;
    const right = this.cursors.right.isDown || this.keys.D.isDown;
    const up = this.cursors.up.isDown || this.keys.W.isDown;
    const down = this.cursors.down.isDown || this.keys.S.isDown;

    let dx = (right ? 1 : 0) - (left ? 1 : 0);
    let dy = (down ? 1 : 0) - (up ? 1 : 0);
    if (dx === 0 && dy === 0) return;

    // Normalize so diagonals aren't faster, and scale by elapsed time
    const length = Math.hypot(dx, dy);
    const step = (PLAYER_SPEED * delta) / 1000;
    dx = (dx / length) * step;
    dy = (dy / length) * step;

    // Try each axis separately so you slide along walls instead of sticking
    if (canWalk(this.player.x + dx, this.player.y)) this.player.x += dx;
    if (canWalk(this.player.x, this.player.y + dy)) this.player.y += dy;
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

  createPlayer() {
    // Draw a tiny character once, then turn it into a reusable texture
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xff9ecb); g.fillRect(4, 14, 16, 20);          // body
    g.fillStyle(0xffe0c2); g.fillRect(2, 0, 20, 16);           // head
    g.fillStyle(0x33415c); g.fillRect(7, 6, 3, 3); g.fillRect(14, 6, 3, 3); // eyes
    g.generateTexture('player', 24, 36);
    g.destroy();

    this.shadow = this.add.ellipse(SPAWN.x, SPAWN.y, 22, 8, 0x000000, 0.2);
    this.player = this.add.image(SPAWN.x, SPAWN.y, 'player').setOrigin(0.5, 1);
  }

  drawGround() {
    const g = this.add.graphics().setDepth(0);
    g.fillStyle(0xf6e7b4); // sand ring
    g.fillEllipse(ISLAND.cx, ISLAND.cy, ISLAND.rx * 2 + 24, ISLAND.ry * 2 + 24);
    g.fillStyle(0x9be37a); // grass
    g.fillEllipse(ISLAND.cx, ISLAND.cy, ISLAND.rx * 2, ISLAND.ry * 2);
    g.fillStyle(0xe9dcc3); // plaza
    g.fillEllipse(FOUNTAIN.x, FOUNTAIN.y - 4, 300, 150);
  }

  drawBuilding(b) {
    const g = this.add.graphics();
    const top = b.y - b.height;
    g.fillStyle(0xffffff); g.fillRect(b.x, top, b.w, b.height + b.h);          // walls
    g.fillStyle(ROOF[b.id]); g.fillRect(b.x - 6, top - 14, b.w + 12, 24);      // roof
    g.fillStyle(0x8a6d4b); g.fillRect(b.x + b.w / 2 - 10, b.y + b.h - 28, 20, 28); // door
    g.setDepth(b.y + b.h);

    this.add.text(b.x + b.w / 2, top - 30, b.label, LABEL_STYLE)
      .setOrigin(0.5)
      .setDepth(b.y + b.h + 1);
  }

  drawTree(t) {
    const g = this.add.graphics();
    g.fillStyle(0x8a6d4b); g.fillRect(t.x - 4, t.y - 16, 8, 16);  // trunk
    g.fillStyle(0x4fb36b); g.fillCircle(t.x, t.y - 34, 24);       // leaves
    g.setDepth(t.y);
  }

  drawFountain() {
    const f = FOUNTAIN;
    const g = this.add.graphics();
    g.fillStyle(0xcfd8e3); g.fillEllipse(f.x, f.y - 12, 84, 40);   // basin
    g.fillStyle(0x7fd3f7); g.fillEllipse(f.x, f.y - 14, 66, 26);   // water
    g.fillStyle(0xcfd8e3); g.fillRect(f.x - 5, f.y - 44, 10, 30);  // pillar
    g.fillStyle(0xffe066); g.fillCircle(f.x, f.y - 48, 7);         // star
    g.setDepth(f.y);
  }
}