import { FruitLabInterface, FruitLabState, FruitLabAnnotation, FrameMetadata } from '../types';
import { GameScene } from '../scenes/GameScene';
import { GAME_CONFIG } from '../config';

export function createFruitLabApi(getScene: () => GameScene | null): FruitLabInterface {
  let frameCounter = 0;

  return {
    getState(): FruitLabState {
      const scene = getScene();
      if (!scene) {
        return {
          isPlaying: false,
          isGameOver: false,
          score: 0,
          missed: 0,
          maxMissed: GAME_CONFIG.maxMissed,
          roundTimeSeconds: 0,
          fps: 0,
          seed: 0,
          autoplay: false,
          activeObjectCount: 0,
          objects: []
        };
      }
      return scene.getState();
    },

    reset(seed?: number): void {
      const scene = getScene();
      if (scene) {
        scene.resetGame(seed);
      }
    },

    start(): void {
      const scene = getScene();
      if (scene) {
        scene.startGame();
      }
    },

    stop(): void {
      const scene = getScene();
      if (scene) {
        scene.stopGame();
      }
    },

    setAutoplay(enabled: boolean): void {
      const scene = getScene();
      if (scene) {
        scene.autoplay = enabled;
        const btn = document.getElementById('btn-autoplay');
        if (btn) {
          btn.textContent = `⚡ Autoplay: ${enabled ? 'ON' : 'OFF'}`;
          btn.className = enabled ? 'btn btn-warning' : 'btn';
        }
      }
    },

    getAnnotations(): FruitLabAnnotation[] {
      const scene = getScene();
      if (!scene) return [];
      return scene.getAnnotations();
    },

    captureFrameMetadata(): FrameMetadata {
      frameCounter++;
      const scene = getScene();
      const state = this.getState();
      const annotations = this.getAnnotations();

      return {
        timestamp: performance.now(),
        frameIndex: frameCounter,
        state,
        annotations,
        canvasWidth: GAME_CONFIG.width,
        canvasHeight: GAME_CONFIG.height
      };
    }
  };
}
