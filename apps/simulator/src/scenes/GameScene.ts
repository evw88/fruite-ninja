import Phaser from 'phaser';
import { Fruit } from '../objects/Fruit';
import { Bomb } from '../objects/Bomb';
import { BladeTrail } from '../objects/BladeTrail';
import { SeededPRNG } from '../utils/prng';
import { GAME_CONFIG } from '../config';
import { FruitKind, FruitLabAnnotation, FruitLabState } from '../types';

export class GameScene extends Phaser.Scene {
  public prng!: SeededPRNG;
  public fruits: Fruit[] = [];
  public bombs: Bomb[] = [];
  public bladeTrail!: BladeTrail;

  public score: number = 0;
  public missed: number = 0;
  public isPlaying: boolean = false;
  public isGameOver: boolean = false;
  public autoplay: boolean = false;

  private isDebug: boolean = false;
  private isHeadless: boolean = false;
  private currentSeed: number = 12345;
  private theme: string = 'wood';

  private nextSpawnTime: number = 0;
  private roundStartTime: number = 0;
  private objectIdCounter: number = 0;

  private debugGraphics!: Phaser.GameObjects.Graphics;
  private backgroundGraphics!: Phaser.GameObjects.Graphics;
  private woodDojoBg?: Phaser.GameObjects.Image;

  // Autoplay swipe timer
  private autoplayTimer: number = 0;

  constructor() {
    super({ key: 'GameScene' });
  }

  public init(): void {
    const params = new URLSearchParams(window.location.search);
    const seedParam = params.get('seed');
    this.currentSeed = seedParam ? parseInt(seedParam, 10) : Math.floor(Math.random() * 1000000);
    this.prng = new SeededPRNG(this.currentSeed);

    this.isDebug = params.get('debug') === 'true';
    this.isHeadless = params.get('headless') === 'true';
    this.theme = params.get('theme') || 'wood';

    if (params.get('autoplay') === 'true') {
      this.autoplay = true;
    }
  }

  public create(): void {
    // 1. Draw rich themed background
    this.drawBackground();

    // 2. Debug graphics layer
    this.debugGraphics = this.add.graphics();
    this.debugGraphics.setDepth(100);

    // 3. Blade trail
    this.bladeTrail = new BladeTrail(this);
    this.bladeTrail.onSliceFruit = (fruit, _cutAngle) => {
      if (!fruit.hasScored) {
        fruit.hasScored = true;
        this.score += fruit.scoreValue;
        this.updateHud();
      }
    };
    this.bladeTrail.onSliceBomb = (_bomb) => {
      this.gameOver('bomb');
    };

    // 4. Start game loop automatically
    this.startGame();

    // Setup HUD update interval
    this.time.addEvent({
      delay: 200,
      loop: true,
      callback: () => this.updateHud()
    });
  }

  private drawBackground(): void {
    if (this.backgroundGraphics) {
      this.backgroundGraphics.destroy();
    }
    this.backgroundGraphics = this.add.graphics();
    this.backgroundGraphics.setDepth(-10);

    const w = GAME_CONFIG.width;
    const h = GAME_CONFIG.height;

    if (this.theme === 'slate' || this.theme === 'dark') {
      this.backgroundGraphics.fillGradientStyle(0x1e293b, 0x1e293b, 0x0f172a, 0x020617, 1);
      this.backgroundGraphics.fillRect(0, 0, w, h);
    } else if (this.theme === 'dojo') {
      this.backgroundGraphics.fillGradientStyle(0x7f1d1d, 0x7f1d1d, 0x450a0a, 0x1c0404, 1);
      this.backgroundGraphics.fillRect(0, 0, w, h);
      // Tatami mat horizontal lines
      this.backgroundGraphics.lineStyle(2, 0x000000, 0.25);
      for (let y = 60; y < h; y += 45) {
        this.backgroundGraphics.lineBetween(0, y, w, y);
      }
    } else {
      // Classic wood plank dojo wall
      this.backgroundGraphics.fillGradientStyle(0x78350f, 0x78350f, 0x451a03, 0x291002, 1);
      this.backgroundGraphics.fillRect(0, 0, w, h);

      // Wood plank vertical divisions
      this.backgroundGraphics.lineStyle(3, 0x1c0a02, 0.7);
      for (let x = 160; x < w; x += 160) {
        this.backgroundGraphics.lineBetween(x, 0, x, h);
      }
      // Subtle wood grain horizontal lines
      this.backgroundGraphics.lineStyle(1, 0x92400e, 0.2);
      for (let y = 20; y < h; y += 28) {
        this.backgroundGraphics.lineBetween(0, y, w, y);
      }
    }
  }

  public startGame(): void {
    this.isPlaying = true;
    this.isGameOver = false;
    this.score = 0;
    this.missed = 0;
    this.roundStartTime = performance.now();
    this.nextSpawnTime = performance.now() + 800;
    this.clearAllObjects();
    this.updateHud();
  }

  public resetGame(seed?: number): void {
    if (seed !== undefined) {
      this.currentSeed = seed;
    }
    this.prng = new SeededPRNG(this.currentSeed);
    this.startGame();
  }

  public stopGame(): void {
    this.isPlaying = false;
    this.updateHud();
  }

  public gameOver(reason: 'bomb' | 'missed'): void {
    if (this.isGameOver) return;
    this.isGameOver = true;
    this.isPlaying = false;
    this.updateHud();

    if (!this.isHeadless) {
      // Visual Game Over Text
      const text = this.add.text(
        GAME_CONFIG.width / 2,
        GAME_CONFIG.height / 2,
        reason === 'bomb' ? '💥 BOMB EXPLODED!' : 'GAME OVER',
        {
          fontFamily: 'Outfit, sans-serif',
          fontSize: '56px',
          fontStyle: 'bold',
          color: reason === 'bomb' ? '#ef4444' : '#f59e0b',
          stroke: '#000000',
          strokeThickness: 8
        }
      );
      text.setOrigin(0.5);
      text.setDepth(200);

      this.tweens.add({
        targets: text,
        scale: { from: 0.5, to: 1.1 },
        duration: 350,
        ease: 'Back.easeOut',
        yoyo: true,
        hold: 800,
        onComplete: () => {
          text.destroy();
        }
      });
    }
  }

  public update(_time: number, delta: number): void {
    const deltaSec = delta / 1000;

    if (this.isPlaying && !this.isGameOver) {
      // 1. Spawner logic
      const now = performance.now();
      if (now >= this.nextSpawnTime) {
        this.spawnGroup();
        const nextInterval = this.prng.range(GAME_CONFIG.minSpawnInterval, GAME_CONFIG.maxSpawnInterval);
        this.nextSpawnTime = now + nextInterval;
      }

      // 2. Autoplay logic (if enabled)
      if (this.autoplay) {
        this.runAutoplay(deltaSec);
      }
    }

    // 3. Update physics for all active fruits
    const activeFruits: Fruit[] = [];
    for (const fruit of this.fruits) {
      if (!fruit.active) continue;

      fruit.updatePhysics(deltaSec, GAME_CONFIG.gravity);

      // Check if dropped off-screen
      if (fruit.isOffScreen(GAME_CONFIG.height + 40)) {
        if (!fruit.isSliced && this.isPlaying && !this.isGameOver) {
          this.missed++;
          this.updateHud();
          if (this.missed >= GAME_CONFIG.maxMissed) {
            this.gameOver('missed');
          }
        }
        fruit.destroy();
      } else {
        activeFruits.push(fruit);
      }
    }
    this.fruits = activeFruits;

    // 4. Update physics for all active bombs
    const activeBombs: Bomb[] = [];
    for (const bomb of this.bombs) {
      if (!bomb.active) continue;

      bomb.updatePhysics(deltaSec, GAME_CONFIG.gravity);

      if (bomb.isOffScreen(GAME_CONFIG.height + 40)) {
        bomb.destroy();
      } else {
        activeBombs.push(bomb);
      }
    }
    this.bombs = activeBombs;

    // 5. Update Blade trail and collision checks
    this.bladeTrail.update(this.fruits, this.bombs);

    // 6. Draw debug overlay if enabled
    if (this.isDebug) {
      this.drawDebugOverlay();
    } else {
      this.debugGraphics.clear();
    }
  }

  private spawnGroup(): void {
    const groupSize = this.prng.int(GAME_CONFIG.minGroupSize, GAME_CONFIG.maxGroupSize);
    const fruitKinds: FruitKind[] = [
      'watermelon',
      'orange',
      'apple',
      'banana',
      'strawberry',
      'coconut',
      'kiwi',
      'pineapple'
    ];

    for (let i = 0; i < groupSize; i++) {
      const isBomb = this.prng.bool(GAME_CONFIG.bombProbability);
      const spawnX = this.prng.range(180, GAME_CONFIG.width - 180);
      const spawnY = GAME_CONFIG.height + 30;

      // Target throw towards center horizontal range
      const targetCenterX = this.prng.range(380, GAME_CONFIG.width - 380);
      const dx = targetCenterX - spawnX;
      const throwVx = dx * this.prng.range(0.4, 0.75);
      const throwVy = this.prng.range(GAME_CONFIG.throwVyMin, GAME_CONFIG.throwVyMax);
      const angVel = this.prng.range(GAME_CONFIG.angularVelocityMin, GAME_CONFIG.angularVelocityMax);

      this.objectIdCounter++;
      const id = `obj_${this.objectIdCounter}_${Date.now()}`;

      if (isBomb) {
        const bomb = new Bomb(this, id, spawnX, spawnY, throwVx, throwVy, angVel);
        this.bombs.push(bomb);
      } else {
        const kind = this.prng.choice(fruitKinds);
        const fruit = new Fruit(this, id, kind, spawnX, spawnY, throwVx, throwVy, angVel);
        this.fruits.push(fruit);
      }
    }
  }

  private runAutoplay(deltaSec: number): void {
    this.autoplayTimer += deltaSec;
    if (this.autoplayTimer < 0.08) return;
    this.autoplayTimer = 0;

    // Find unsliced fruits that are within safe reach and not close to bombs
    const unslicedFruits = this.fruits.filter(f => f.active && !f.isSliced && f.y < GAME_CONFIG.height - 40 && f.y > 60);
    if (unslicedFruits.length === 0) return;

    for (const fruit of unslicedFruits) {
      // Check distance to any active bomb
      let isSafe = true;
      for (const bomb of this.bombs) {
        if (!bomb.active || bomb.isExploded) continue;
        const dist = Phaser.Math.Distance.Between(fruit.x, fruit.y, bomb.x, bomb.y);
        if (dist < 130) {
          isSafe = false;
          break;
        }
      }

      if (isSafe) {
        // Execute swipe across fruit
        const swipeLength = fruit.radius + 30;
        const angle = fruit.angularVelocity >= 0 ? Math.PI / 4 : -Math.PI / 4;
        const p1 = {
          x: fruit.x - Math.cos(angle) * swipeLength,
          y: fruit.y - Math.sin(angle) * swipeLength
        };
        const p2 = {
          x: fruit.x + Math.cos(angle) * swipeLength,
          y: fruit.y + Math.sin(angle) * swipeLength
        };

        this.bladeTrail.swipeSegment(p1, p2, this.fruits, this.bombs);
        break; // one swipe per step
      }
    }
  }

  private drawDebugOverlay(): void {
    this.debugGraphics.clear();

    const annotations = this.getAnnotations();

    for (const ann of annotations) {
      if (!ann.visible) continue;

      const isBomb = ann.classId === 1;
      const strokeColor = isBomb ? 0xef4444 : 0x22c55e;

      // 1. Bounding Box
      this.debugGraphics.lineStyle(2, strokeColor, 0.9);
      this.debugGraphics.strokeRect(
        ann.x - ann.width / 2,
        ann.y - ann.height / 2,
        ann.width,
        ann.height
      );

      // 2. Collision Circle
      this.debugGraphics.lineStyle(1.5, strokeColor, 0.5);
      this.debugGraphics.strokeCircle(ann.x, ann.y, ann.radius);

      // 3. Center Point
      this.debugGraphics.fillStyle(strokeColor, 1);
      this.debugGraphics.fillCircle(ann.x, ann.y, 3);

      // 4. Velocity Vector Arrow
      const arrowScale = 0.15;
      this.debugGraphics.lineStyle(1.5, 0x38bdf8, 0.8);
      this.debugGraphics.lineBetween(ann.x, ann.y, ann.x + ann.vx * arrowScale, ann.y + ann.vy * arrowScale);
    }
  }

  public getAnnotations(): FruitLabAnnotation[] {
    const annotations: FruitLabAnnotation[] = [];

    for (const fruit of this.fruits) {
      if (fruit.active && !fruit.isSliced) {
        annotations.push(fruit.getAnnotation());
      }
    }

    for (const bomb of this.bombs) {
      if (bomb.active && !bomb.isExploded) {
        annotations.push(bomb.getAnnotation());
      }
    }

    return annotations;
  }

  public getState(): FruitLabState {
    const annotations = this.getAnnotations();
    const roundTimeSeconds = (performance.now() - this.roundStartTime) / 1000;

    return {
      isPlaying: this.isPlaying,
      isGameOver: this.isGameOver,
      score: this.score,
      missed: this.missed,
      maxMissed: GAME_CONFIG.maxMissed,
      roundTimeSeconds: Math.round(roundTimeSeconds * 100) / 100,
      fps: Math.round(this.game.loop.actualFps),
      seed: this.currentSeed,
      autoplay: this.autoplay,
      activeObjectCount: annotations.length,
      objects: annotations
    };
  }

  private clearAllObjects(): void {
    for (const f of this.fruits) {
      f.destroy();
    }
    this.fruits = [];

    for (const b of this.bombs) {
      b.destroy();
    }
    this.bombs = [];

    this.bladeTrail.clear();
  }

  private updateHud(): void {
    const scoreEl = document.getElementById('hud-score');
    if (scoreEl) scoreEl.textContent = this.score.toString();

    const missedEl = document.getElementById('hud-missed');
    if (missedEl) missedEl.textContent = `${this.missed} / ${GAME_CONFIG.maxMissed}`;

    const statusEl = document.getElementById('hud-status');
    if (statusEl) {
      if (this.isGameOver) {
        statusEl.textContent = 'GAME OVER';
        statusEl.style.background = 'rgba(239, 68, 68, 0.2)';
        statusEl.style.borderColor = 'rgba(239, 68, 68, 0.5)';
        statusEl.style.color = '#f87171';
      } else if (this.isPlaying) {
        statusEl.textContent = 'PLAYING';
        statusEl.style.background = 'rgba(16, 185, 129, 0.2)';
        statusEl.style.borderColor = 'rgba(16, 185, 129, 0.5)';
        statusEl.style.color = '#34d399';
      } else {
        statusEl.textContent = 'PAUSED';
        statusEl.style.background = 'rgba(245, 158, 11, 0.2)';
        statusEl.style.borderColor = 'rgba(245, 158, 11, 0.5)';
        statusEl.style.color = '#fbbf24';
      }
    }

    const fpsEl = document.getElementById('hud-fps');
    if (fpsEl) fpsEl.textContent = Math.round(this.game.loop.actualFps).toString();
  }
}
