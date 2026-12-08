import Phaser from 'phaser';
import { Fruit } from './Fruit';
import { Bomb } from './Bomb';
import { segmentIntersectsCircle, Point } from '../utils/math';
import { GAME_CONFIG } from '../config';

export interface BladePoint {
  x: number;
  y: number;
  time: number;
}

export class BladeTrail {
  private scene: Phaser.Scene;
  private graphics: Phaser.GameObjects.Graphics;
  private points: BladePoint[] = [];
  private isPointerDown: boolean = false;
  private maxLifeMs: number = 180; // duration points remain active in trail
  private minCutSpeed: number = GAME_CONFIG.bladeMinCutSpeed;

  public onSliceFruit?: (fruit: Fruit, cutAngle: number) => void;
  public onSliceBomb?: (bomb: Bomb) => void;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.graphics = scene.add.graphics();
    this.graphics.setDepth(50);

    this.setupInputListeners();
  }

  private setupInputListeners(): void {
    this.scene.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.isPointerDown = true;
      this.addPoint(pointer.x, pointer.y);
    });

    this.scene.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.isPointerDown) {
        this.addPoint(pointer.x, pointer.y);
      }
    });

    this.scene.input.on('pointerup', () => {
      this.isPointerDown = false;
    });

    this.scene.input.on('pointerupoutside', () => {
      this.isPointerDown = false;
    });
  }

  public addPoint(x: number, y: number): void {
    const now = performance.now();
    const newPt: BladePoint = { x, y, time: now };

    if (this.points.length > 0) {
      const prev = this.points[this.points.length - 1];
      const dist = Phaser.Math.Distance.Between(prev.x, prev.y, x, y);
      if (dist >= 4) {
        // Emit blade sparkle particle occasionally
        if (Math.random() < 0.35) {
          this.emitSparkle(x, y);
        }
        this.points.push(newPt);
      }
    } else {
      this.points.push(newPt);
    }
  }

  /**
   * Directly inject a programmatic swipe segment (e.g. from Autoplay or Inference Agent)
   */
  public swipeSegment(from: Point, to: Point, fruits: Fruit[], bombs: Bomb[]): void {
    this.addPoint(from.x, from.y);
    this.addPoint(to.x, to.y);
    this.testCollision(from, to, fruits, bombs);
  }

  private emitSparkle(x: number, y: number): void {
    const spark = this.scene.add.sprite(x, y, 'blade_particle');
    spark.setScale(Phaser.Math.FloatBetween(0.4, 0.8));
    spark.setDepth(51);

    this.scene.tweens.add({
      targets: spark,
      alpha: 0,
      scale: 0.1,
      duration: 120,
      onComplete: () => {
        spark.destroy();
      }
    });
  }

  public update(fruits: Fruit[], bombs: Bomb[]): void {
    const now = performance.now();

    // Prune stale points
    this.points = this.points.filter(pt => now - pt.time <= this.maxLifeMs);

    // If pointer is down and moving, check collisions for latest segment
    if (this.points.length >= 2) {
      const p1 = this.points[this.points.length - 2];
      const p2 = this.points[this.points.length - 1];
      const dist = Phaser.Math.Distance.Between(p1.x, p1.y, p2.x, p2.y);
      const dt = Math.max(0.001, (p2.time - p1.time) / 1000);
      const speed = dist / dt;

      if (speed >= this.minCutSpeed || this.points.length > 2) {
        this.testCollision(p1, p2, fruits, bombs);
      }
    }

    this.drawTrail();
  }

  private testCollision(p1: Point, p2: Point, fruits: Fruit[], bombs: Bomb[]): void {
    const cutAngle = Math.atan2(p2.y - p1.y, p2.x - p1.x);

    // Check Fruits
    for (const fruit of fruits) {
      if (!fruit.active || fruit.isSliced) continue;
      if (segmentIntersectsCircle(p1, p2, { x: fruit.x, y: fruit.y }, fruit.radius)) {
        fruit.slice(cutAngle);
        if (this.onSliceFruit) {
          this.onSliceFruit(fruit, cutAngle);
        }
      }
    }

    // Check Bombs
    for (const bomb of bombs) {
      if (!bomb.active || bomb.isExploded) continue;
      if (segmentIntersectsCircle(p1, p2, { x: bomb.x, y: bomb.y }, bomb.radius)) {
        bomb.explode();
        if (this.onSliceBomb) {
          this.onSliceBomb(bomb);
        }
      }
    }
  }

  private drawTrail(): void {
    this.graphics.clear();
    if (this.points.length < 2) return;

    const now = performance.now();

    for (let i = 0; i < this.points.length - 1; i++) {
      const p1 = this.points[i];
      const p2 = this.points[i + 1];

      const ageRatio1 = 1 - Math.min(1, (now - p1.time) / this.maxLifeMs);
      const ageRatio2 = 1 - Math.min(1, (now - p2.time) / this.maxLifeMs);
      const avgRatio = (ageRatio1 + ageRatio2) / 2;

      if (avgRatio <= 0.05) continue;

      // Outer glow
      this.graphics.lineStyle(12 * avgRatio, 0x06b6d4, 0.45 * avgRatio);
      this.graphics.lineBetween(p1.x, p1.y, p2.x, p2.y);

      // Mid cyan layer
      this.graphics.lineStyle(6 * avgRatio, 0x38bdf8, 0.75 * avgRatio);
      this.graphics.lineBetween(p1.x, p1.y, p2.x, p2.y);

      // Core white blade
      this.graphics.lineStyle(2.5 * avgRatio, 0xffffff, 0.95 * avgRatio);
      this.graphics.lineBetween(p1.x, p1.y, p2.x, p2.y);
    }
  }

  public clear(): void {
    this.points = [];
    this.graphics.clear();
  }
}
