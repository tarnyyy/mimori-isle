import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { createGameConfig } from '../game/config';

export default function GameCanvas() {
  const containerRef = useRef(null);

  useEffect(() => {
    const game = new Phaser.Game(createGameConfig(containerRef.current));
    return () => game.destroy(true); // cleanup: remove the canvas and stop the loop
  }, []);

  return <div ref={containerRef} style={{ width: '100%', height: '100%' }} />;
}