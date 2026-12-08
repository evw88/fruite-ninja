import Phaser from 'phaser';
import {
  createWatermelonTextures,
  createOrangeTextures,
  createAppleTextures,
  createBananaTextures,
  createStrawberryTextures,
  createCoconutTextures,
  createKiwiTextures,
  createPineappleTextures,
  createBombTextures,
  createParticleTextures
} from '../utils/procedural';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  public preload(): void {
    // Generate all procedural fruit textures
    const wm = createWatermelonTextures();
    this.textures.addCanvas('fruit_watermelon_whole', wm.whole);
    this.textures.addCanvas('fruit_watermelon_half1', wm.half1);
    this.textures.addCanvas('fruit_watermelon_half2', wm.half2);

    const orange = createOrangeTextures();
    this.textures.addCanvas('fruit_orange_whole', orange.whole);
    this.textures.addCanvas('fruit_orange_half1', orange.half1);
    this.textures.addCanvas('fruit_orange_half2', orange.half2);

    const apple = createAppleTextures();
    this.textures.addCanvas('fruit_apple_whole', apple.whole);
    this.textures.addCanvas('fruit_apple_half1', apple.half1);
    this.textures.addCanvas('fruit_apple_half2', apple.half2);

    const banana = createBananaTextures();
    this.textures.addCanvas('fruit_banana_whole', banana.whole);
    this.textures.addCanvas('fruit_banana_half1', banana.half1);
    this.textures.addCanvas('fruit_banana_half2', banana.half2);

    const straw = createStrawberryTextures();
    this.textures.addCanvas('fruit_strawberry_whole', straw.whole);
    this.textures.addCanvas('fruit_strawberry_half1', straw.half1);
    this.textures.addCanvas('fruit_strawberry_half2', straw.half2);

    const coconut = createCoconutTextures();
    this.textures.addCanvas('fruit_coconut_whole', coconut.whole);
    this.textures.addCanvas('fruit_coconut_half1', coconut.half1);
    this.textures.addCanvas('fruit_coconut_half2', coconut.half2);

    const kiwi = createKiwiTextures();
    this.textures.addCanvas('fruit_kiwi_whole', kiwi.whole);
    this.textures.addCanvas('fruit_kiwi_half1', kiwi.half1);
    this.textures.addCanvas('fruit_kiwi_half2', kiwi.half2);

    const pine = createPineappleTextures();
    this.textures.addCanvas('fruit_pineapple_whole', pine.whole);
    this.textures.addCanvas('fruit_pineapple_half1', pine.half1);
    this.textures.addCanvas('fruit_pineapple_half2', pine.half2);

    // Generate Bomb textures
    const bomb = createBombTextures();
    this.textures.addCanvas('bomb_whole', bomb.whole);
    this.textures.addCanvas('bomb_spark', bomb.spark);
    this.textures.addCanvas('bomb_explosion', bomb.explosion);

    // Generate Particle textures
    const particles = createParticleTextures();
    for (const [key, canvas] of Object.entries(particles)) {
      this.textures.addCanvas(key, canvas);
    }
  }

  public create(): void {
    this.scene.start('GameScene');
  }
}
