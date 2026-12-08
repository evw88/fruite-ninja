import Phaser from 'phaser';
import { FruitKind, FruitLabAnnotation } from '../types';
import { GAME_CONFIG } from '../config';
import { getRotatedAABB, toYoloFormat } from '../utils/math';

export class Fruit extends Phaser.GameObjects.Container {
  public readonly id: string;
  public readonly fruitKind: FruitKind;
  public readonly classId: 0 = 0;
  public readonly className = 'fruit';
  public readonly radius: number;
  public readonly scoreValue: number;
  public readonly juiceColor: string;

  public vx: number;
  public vy: number;
  public angularVelocity: number;
  public isSliced: boolean = false;
  public hasScored: boolean = false;

  private wholeSprite: Phaser.GameObjects.Sprite;
  private half1Sprite?: Phaser.GameObjects.Sprite;
  private half2Sprite?: Phaser.GameObjects.Sprite;

  private half1Vx: number = 0;
  private half1Vy: number = 0;
  private half1AngVel: number = 0;

  private half2Vx: number = 0;
  private half2Vy: number = 0;
  private half2AngVel: number = 0;

  constructor(
    scene: Phaser.Scene,
    id: string,
    kind: FruitKind,
    x: number,
    y: number,
    vx: number,
    vy: number,
    angularVelocity: number
  ) {
    super(scene, x, y);
    this.id = id;
    this.fruitKind = kind;
    const config = GAME_CONFIG.fruits[kind];
    this.radius = config.radius;
    this.scoreValue = config.score;
    this.juiceColor = config.juiceColor;
    this.vx = vx;
    this.vy = vy;
    this.angularVelocity = angularVelocity;

    // Main whole sprite
    this.wholeSprite = scene.add.sprite(0, 0, `fruit_${kind}_whole`);
    this.add(this.wholeSprite);

    scene.add.existing(this);
  }

  public updatePhysics(deltaSec: number, gravity: number): void {
    if (!this.active) return;

    if (!this.isSliced) {
      this.vy += gravity * deltaSec;
      this.x += this.vx * deltaSec;
      this.y += this.vy * deltaSec;
      this.rotation += this.angularVelocity * deltaSec;
    } else {
      // Update sliced halves
      if (this.half1Sprite && this.half2Sprite) {
        this.half1Vy += gravity * deltaSec;
        this.half1Sprite.x += this.half1Vx * deltaSec;
        this.half1Sprite.y += this.half1Vy * deltaSec;
        this.half1Sprite.rotation += this.half1AngVel * deltaSec;

        this.half2Vy += gravity * deltaSec;
        this.half2Sprite.x += this.half2Vx * deltaSec;
        this.half2Sprite.y += this.half2Vy * deltaSec;
        this.half2Sprite.rotation += this.half2AngVel * deltaSec;
      }
    }
  }

  public slice(cutAngle: number): void {
    if (this.isSliced) return;
    this.isSliced = true;
    this.wholeSprite.setVisible(false);

    // Create halves
    const normalAngle = cutAngle + Math.PI / 2;
    const impulseSpeed = GAME_CONFIG.sliceImpulseSpeed;

    this.half1Sprite = this.scene.add.sprite(0, 0, `fruit_${this.fruitKind}_half1`);
    this.half2Sprite = this.scene.add.sprite(0, 0, `fruit_${this.fruitKind}_half2`);

    this.half1Sprite.setRotation(cutAngle);
    this.half2Sprite.setRotation(cutAngle);

    this.add(this.half1Sprite);
    this.add(this.half2Sprite);

    this.half1Vx = this.vx + Math.cos(normalAngle) * impulseSpeed;
    this.half1Vy = this.vy + Math.sin(normalAngle) * impulseSpeed - 60;
    this.half1AngVel = -GAME_CONFIG.sliceAngularImpulse;

    this.half2Vx = this.vx - Math.cos(normalAngle) * impulseSpeed;
    this.half2Vy = this.vy - Math.sin(normalAngle) * impulseSpeed - 60;
    this.half2AngVel = GAME_CONFIG.sliceAngularImpulse;

    // Spawn juice splatter particles
    this.emitJuiceSplash();
  }

  private emitJuiceSplash(): void {
    const numDroplets = 14;
    const colorHex = Phaser.Display.Color.HexStringToColor(this.juiceColor).color;

    for (let i = 0; i < numDroplets; i++) {
      const particle = this.scene.add.sprite(this.x, this.y, 'particle_droplet');
      particle.setTint(colorHex);
      particle.setScale(Phaser.Math.FloatBetween(0.4, 1.1));

      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const speed = Phaser.Math.FloatBetween(120, 360);
      const pvx = Math.cos(angle) * speed;
      const pvy = Math.sin(angle) * speed - 80;

      this.scene.tweens.add({
        targets: particle,
        x: particle.x + pvx * 0.4,
        y: particle.y + pvy * 0.4 + 100,
        alpha: { from: 1, to: 0 },
        scale: { from: particle.scale, to: 0.1 },
        duration: 450,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          particle.destroy();
        }
      });
    }
  }

  public isOffScreen(maxY: number = 760): boolean {
    if (!this.isSliced) {
      return this.y > maxY && this.vy > 0;
    } else {
      const h1Y = this.y + (this.half1Sprite?.y ?? 0);
      const h2Y = this.y + (this.half2Sprite?.y ?? 0);
      return h1Y > maxY && h2Y > maxY;
    }
  }

  public getAnnotation(): FruitLabAnnotation {
    const diameter = this.radius * 2;
    const aabb = getRotatedAABB(this.x, this.y, diameter, diameter, this.rotation);
    const onScreen =
      aabb.maxX >= 0 && aabb.minX <= GAME_CONFIG.width && aabb.maxY >= 0 && aabb.minY <= GAME_CONFIG.height;

    const yolo = toYoloFormat(this.x, this.y, aabb.width, aabb.height, GAME_CONFIG.width, GAME_CONFIG.height);

    return {
      id: this.id,
      classId: 0,
      className: 'fruit',
      fruitKind: this.fruitKind,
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
      isSliced: this.isSliced,
      yolo: {
        classId: 0,
        ...yolo
      }
    };
  }
}
