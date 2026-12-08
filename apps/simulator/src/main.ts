import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { GameScene } from './scenes/GameScene';
import { createFruitLabApi } from './api/fruitLabApi';
import { GAME_CONFIG } from './config';

// Handle query parameter flags
const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get('headless') === 'true') {
  document.body.classList.add('headless');
}

const phaserConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: GAME_CONFIG.width,
  height: GAME_CONFIG.height,
  backgroundColor: '#110e1a',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME_CONFIG.width,
    height: GAME_CONFIG.height
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false
    }
  },
  scene: [BootScene, GameScene]
};

const game = new Phaser.Game(phaserConfig);

function getGameScene(): GameScene | null {
  return game.scene.getScene('GameScene') as GameScene | null;
}

// Expose global fruitLab API
const api = createFruitLabApi(getGameScene);
window.__fruitLab = api;

// Bind UI Buttons
window.addEventListener('DOMContentLoaded', () => {
  const btnTogglePlay = document.getElementById('btn-toggle-play');
  const btnReset = document.getElementById('btn-reset');
  const btnAutoplay = document.getElementById('btn-autoplay');
  const btnEmergencyStop = document.getElementById('btn-emergency-stop');

  if (btnTogglePlay) {
    btnTogglePlay.addEventListener('click', () => {
      const state = api.getState();
      if (state.isPlaying) {
        api.stop();
        btnTogglePlay.textContent = '▶ Start';
        btnTogglePlay.className = 'btn btn-primary';
      } else {
        api.start();
        btnTogglePlay.textContent = '⏸ Pause';
        btnTogglePlay.className = 'btn';
      }
    });
  }

  if (btnReset) {
    btnReset.addEventListener('click', () => {
      api.reset();
      if (btnTogglePlay) {
        btnTogglePlay.textContent = '⏸ Pause';
        btnTogglePlay.className = 'btn';
      }
    });
  }

  if (btnAutoplay) {
    btnAutoplay.addEventListener('click', () => {
      const state = api.getState();
      api.setAutoplay(!state.autoplay);
    });
  }

  if (btnEmergencyStop) {
    btnEmergencyStop.addEventListener('click', () => {
      api.stop();
      api.setAutoplay(false);
      if (btnTogglePlay) {
        btnTogglePlay.textContent = '▶ Start';
        btnTogglePlay.className = 'btn btn-primary';
      }
    });
  }
});
