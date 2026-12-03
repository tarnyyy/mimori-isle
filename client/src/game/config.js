import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '@mimori/shared/islandMap.js';
import { IslandScene } from './scenes/IslandScene';

export function createGameConfig(parent) {
  return {
    type: Phaser.AUTO,
    parent,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#7fd3f7',
    pixelArt: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [IslandScene],
  };
}