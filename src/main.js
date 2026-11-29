// SIGNAL 07: THE LUMEN MYSTERY — entry point.
import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from './core/palette.js';
import { BootScene } from './scenes/BootScene.js';
import { TitleScene } from './scenes/TitleScene.js';
import { StationScene } from './scenes/StationScene.js';
import { UIScene } from './scenes/UIScene.js';
import { EndingScene } from './scenes/EndingScene.js';
import { RestorePuzzle } from './puzzles/RestorePuzzle.js';
import { ComparePuzzle } from './puzzles/ComparePuzzle.js';
import { SequencePuzzle } from './puzzles/SequencePuzzle.js';

const config = {
  type: Phaser.AUTO,
  parent: 'game-root',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#05070d',
  pixelArt: true,
  roundPixels: true,
  antialias: false,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
  },
  physics: {
    default: 'arcade',
    arcade: { gravity: { x: 0, y: 0 }, debug: false },
  },
  input: { activePointers: 3 },
  scene: [BootScene, TitleScene, StationScene, UIScene, RestorePuzzle, ComparePuzzle, SequencePuzzle, EndingScene],
};

const game = new Phaser.Game(config);
window.SIGNAL07 = window.SIGNAL07 || {};
window.SIGNAL07.game = game;
window.SIGNAL07.version = '1.0.0';

game.events.once('ready', () => {
  if (game.canvas) {
    game.canvas.addEventListener('contextmenu', (event) => event.preventDefault());
    game.canvas.setAttribute('aria-label', 'SIGNAL 07: The Lumen Mystery game canvas');
  }
});

window.addEventListener('pointerdown', () => {
  if (window.SIGNAL07 && window.SIGNAL07.game) window.SIGNAL07.game.canvas?.focus?.();
});
