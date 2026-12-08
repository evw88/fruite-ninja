import Phaser from 'phaser';
import { FruitLabAnnotation } from '../types';
import { GAME_CONFIG } from '../config';
import { getRotatedAABB, toYoloFormat } from '../utils/math';

export class Bomb extends Phaser.GameObjects.Container {
  public readonly id: string;
  public readonly classId: 1 = 1;
  public readonly className = 'bomb' as const;
  public readonly radius: number = GAME_CONFIG.bomb.radius;

  public vx: number;
  public vy: number;
  public angularVelocity: number;
  public isExploded: boolean = false;

  private wholeSprite: Phaser.GameObjects.Sprite;
  private sparkTimer: number = 0;

  constructor(
    scene: Phaser.Scene,
    id: string,
    x: number,
    y: number,
    vx: number,
    vy: number,
    angularVelocity: number
  ) {
    super(scene, x, y);
    this.id = id;
    this.vx = vx;
    this.vy = vy;
    this.angularVelocity = angularVelocity;

    this.wholeSprite = scene.add.sprite(0, 0, 'bomb_whole');
    this.add(this.wholeSprite);

    scene.add.existing(this);
  }

  public updatePhysics(deltaSec: number, gravity: number): void {
    if (!this.active || this.isExploded) return;

    this.vy += gravity * deltaSec;
    this.x += this.vx * deltaSec;
    this.y += this.vy * deltaSec;
    this.rotation += this.angularVelocity * deltaSec;

    // Emit fuse sparks
    this.sparkTimer += deltaSec;
    if (this.sparkTimer >= 0.05) {
      this.sparkTimer = 0;
      this.emitFuseSpark();
    }
  }

  private emitFuseSpark(): void {
    // Fuse tip is approximately at (8, -radius - 22) in local space
    const localX = 8;
    const localY = -this.radius - 20;

    const cos = Math.cos(this.rotation);
    const sin = Math.sin(this.rotation);
    const worldX = this.x + (localX * cos - localY * sin);
    const worldY = this.y + (localX * sin + localY * cos);

    const spark = this.scene.add.sprite(worldX, worldY, 'bomb_spark');
    spark.setScale(Phaser.Math.FloatBetween(0.5, 0.9));

    this.scene.tweens.add({
      targets: spark,
      x: worldX + Phaser.Math.FloatBetween(-15, 15),
      y: worldY + Phaser.Math.FloatBetween(-15, 15),
      alpha: { from: 1, to: 0 },
      scale: 0.1,
      duration: 180,
      onComplete: () => {
        spark.destroy();
      }
    });
  }

  public explode(): void {
    if (this.isExploded) return;
    this.isExploded = true;
    this.wholeSprite.setVisible(false);

    // Screen camera shake
    this.scene.cameras.main.shake(400, 0.025);

    // Flash explosion visual
    const flash = this.scene.add.sprite(this.x, this.y, 'bomb_explosion');
    flash.setScale(0.5);

    this.scene.tweens.add({
      targets: flash,
      scale: 2.2,
      alpha: { from: 1, to: 0 },
      duration: 500,
      ease: 'Quad.easeOut',
      onComplete: () => {
        flash.destroy();
      }
    });

    // Dark smoke & fiery debris particles
    for (let i = 0; i < 25; i++) {
      const p = this.scene.add.sprite(this.x, this.y, 'particle_droplet');
      p.setTint(i % 2 === 0 ? 0xff4500 : 0x334155);
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const speed = Phaser.Math.FloatBetween(100, 450);

      this.scene.tweens.add({
        targets: p,
        x: this.x + Math.cos(angle) * speed * 0.5,
        y: this.y + Math.sin(angle) * speed * 0.5 + 50,
        alpha: { from: 1, to: 0 },
        scale: { from: 1.5, to: 0.2 },
        duration: 600,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          p.destroy();
        }
      });
    }
  }

  public isOffScreen(maxY: number = 760): boolean {
    return this.y > maxY && this.vy > 0;
  }

  public getAnnotation(): FruitLabAnnotation {
    const diameter = this.radius * 2;
    const aabb = getRotatedAABB(this.x, this.y, diameter, diameter, this.rotation);
    const onScreen =
      aabb.maxX >= 0 && aabb.minX <= GAME_CONFIG.width && aabb.maxY >= 0 && aabb.minY <= GAME_CONFIG.height;

    const yolo = toYoloFormat(this.x, this.y, aabb.width, aabb.height, GAME_CONFIG.width, GAME_CONFIG.height);

    return {
      id: this.id,
      classId: 1,
      className: 'bomb',
      x: this.x,
      y: this.y,
      width: aabb.width,
      height: aabb.height,
      radius: this.radius,
      vx: this.vx,
      vy: this.vy,
      rotation: this.rotation,
      angularVelocity: this.angularVelocity,
      visible: this.visible && this.active,
      onScreen,
      isSliced: this.isExploded,
      yolo: {
        classId: 1,
        ...yolo
      }
    };
  }
}
