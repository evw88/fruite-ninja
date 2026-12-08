import { FruitKind } from '../types';

/**
 * Procedural texture generator for Fruit Vision Simulator
 * Renders rich procedural sprites to Canvas and registers them in Phaser texture cache
 */

function createCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

// -------------------------------------------------------------
// Watermelon Procedural Texture
// -------------------------------------------------------------
export function createWatermelonTextures(): { whole: HTMLCanvasElement; half1: HTMLCanvasElement; half2: HTMLCanvasElement } {
  const size = 128;
  const radius = 48;
  const center = size / 2;

  // Whole
  const whole = createCanvas(size, size);
  const ctx = whole.getContext('2d')!;

  // Base green gradient
  const grad = ctx.createRadialGradient(center - 15, center - 15, 8, center, center, radius);
  grad.addColorStop(0, '#4ade80');
  grad.addColorStop(0.7, '#16a34a');
  grad.addColorStop(1, '#14532d');

  ctx.beginPath();
  ctx.arc(center, center, radius, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  // Dark green wavy stripes
  ctx.save();
  ctx.beginPath();
  ctx.arc(center, center, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = '#052e16';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  for (let i = -radius; i <= radius; i += 18) {
    ctx.beginPath();
    ctx.moveTo(center + i, center - radius);
    ctx.bezierCurveTo(center + i + 12, center - 10, center + i - 12, center + 10, center + i, center + radius);
    ctx.stroke();
  }
  // Specular shine
  ctx.beginPath();
  ctx.ellipse(center - 18, center - 20, 10, 5, -Math.PI / 4, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fill();
  ctx.restore();

  // Helper for halves
  function createHalf(flip: boolean): HTMLCanvasElement {
    const half = createCanvas(size, size);
    const hctx = half.getContext('2d')!;
    hctx.save();
    hctx.translate(center, center);
    if (flip) hctx.scale(1, -1);

    // Outer rind (semi-circle)
    hctx.beginPath();
    hctx.arc(0, 0, radius, 0, Math.PI, false);
    hctx.closePath();
    hctx.fillStyle = '#16a34a';
    hctx.fill();

    // Inner light green rind
    hctx.beginPath();
    hctx.arc(0, 0, radius - 4, 0, Math.PI, false);
    hctx.closePath();
    hctx.fillStyle = '#bbf7d0';
    hctx.fill();

    // Red flesh
    hctx.beginPath();
    hctx.arc(0, 0, radius - 8, 0, Math.PI, false);
    hctx.closePath();
    const redGrad = hctx.createRadialGradient(0, 0, 4, 0, 15, radius - 8);
    redGrad.addColorStop(0, '#f87171');
    redGrad.addColorStop(1, '#dc2626');
    hctx.fillStyle = redGrad;
    hctx.fill();

    // Black seeds
    hctx.fillStyle = '#0f172a';
    const seedAngles = [0.4, 0.8, 1.2, 1.6, 2.0, 2.4, 2.8];
    seedAngles.forEach(a => {
      const sx = Math.cos(a) * (radius - 20);
      const sy = Math.sin(a) * (radius - 20);
      hctx.beginPath();
      hctx.ellipse(sx, sy, 3, 1.8, a + Math.PI / 2, 0, Math.PI * 2);
      hctx.fill();
    });

    hctx.restore();
    return half;
  }

  return { whole, half1: createHalf(false), half2: createHalf(true) };
}

// -------------------------------------------------------------
// Orange Procedural Texture
// -------------------------------------------------------------
export function createOrangeTextures(): { whole: HTMLCanvasElement; half1: HTMLCanvasElement; half2: HTMLCanvasElement } {
  const size = 110;
  const radius = 38;
  const center = size / 2;

  // Whole
  const whole = createCanvas(size, size);
  const ctx = whole.getContext('2d')!;

  const grad = ctx.createRadialGradient(center - 12, center - 12, 6, center, center, radius);
  grad.addColorStop(0, '#fdba74');
  grad.addColorStop(0.6, '#f97316');
  grad.addColorStop(1, '#c2410c');

  ctx.beginPath();
  ctx.arc(center, center, radius, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  // Dimple texture
  ctx.fillStyle = 'rgba(194, 65, 12, 0.4)';
  for (let a = 0; a < Math.PI * 2; a += 0.5) {
    const r = radius * 0.7;
    ctx.beginPath();
    ctx.arc(center + Math.cos(a) * r, center + Math.sin(a) * r, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Little green stem leaf
  ctx.beginPath();
  ctx.ellipse(center, center - radius + 2, 5, 2.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#15803d';
  ctx.fill();

  // Halves
  function createHalf(flip: boolean): HTMLCanvasElement {
    const half = createCanvas(size, size);
    const hctx = half.getContext('2d')!;
    hctx.save();
    hctx.translate(center, center);
    if (flip) hctx.scale(1, -1);

    // Orange peel
    hctx.beginPath();
    hctx.arc(0, 0, radius, 0, Math.PI, false);
    hctx.closePath();
    hctx.fillStyle = '#ea580c';
    hctx.fill();

    // White pith
    hctx.beginPath();
    hctx.arc(0, 0, radius - 3, 0, Math.PI, false);
    hctx.closePath();
    hctx.fillStyle = '#ffedd5';
    hctx.fill();

    // Segments
    hctx.fillStyle = '#f97316';
    const segCount = 6;
    for (let i = 0; i < segCount; i++) {
      const a1 = (i / segCount) * Math.PI + 0.08;
      const a2 = ((i + 1) / segCount) * Math.PI - 0.08;
      hctx.beginPath();
      hctx.moveTo(0, 2);
      hctx.arc(0, 2, radius - 7, a1, a2, false);
      hctx.closePath();
      hctx.fill();
    }

    hctx.restore();
    return half;
  }

  return { whole, half1: createHalf(false), half2: createHalf(true) };
}

// -------------------------------------------------------------
// Apple Procedural Texture
// -------------------------------------------------------------
export function createAppleTextures(): { whole: HTMLCanvasElement; half1: HTMLCanvasElement; half2: HTMLCanvasElement } {
  const size = 110;
  const radius = 36;
  const center = size / 2;

  const whole = createCanvas(size, size);
  const ctx = whole.getContext('2d')!;

  const grad = ctx.createRadialGradient(center - 10, center - 10, 6, center, center, radius);
  grad.addColorStop(0, '#f87171');
  grad.addColorStop(0.5, '#ef4444');
  grad.addColorStop(1, '#991b1b');

  ctx.beginPath();
  ctx.arc(center, center, radius, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  // Stem
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(center, center - radius + 5);
  ctx.quadraticCurveTo(center + 6, center - radius - 8, center + 4, center - radius - 14);
  ctx.stroke();

  // Leaf
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.ellipse(center + 8, center - radius - 6, 6, 3, Math.PI / 4, 0, Math.PI * 2);
  ctx.fill();

  // Specular shine
  ctx.beginPath();
  ctx.ellipse(center - 14, center - 14, 8, 4, -Math.PI / 4, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.fill();

  function createHalf(flip: boolean): HTMLCanvasElement {
    const half = createCanvas(size, size);
    const hctx = half.getContext('2d')!;
    hctx.save();
    hctx.translate(center, center);
    if (flip) hctx.scale(1, -1);

    // Red skin
    hctx.beginPath();
    hctx.arc(0, 0, radius, 0, Math.PI, false);
    hctx.closePath();
    hctx.fillStyle = '#dc2626';
    hctx.fill();

    // Apple core flesh
    hctx.beginPath();
    hctx.arc(0, 0, radius - 4, 0, Math.PI, false);
    hctx.closePath();
    hctx.fillStyle = '#fef08a';
    hctx.fill();

    // Core star & seeds
    hctx.fillStyle = '#78350f';
    hctx.beginPath();
    hctx.ellipse(-6, 12, 3, 1.8, 0.3, 0, Math.PI * 2);
    hctx.ellipse(6, 12, 3, 1.8, -0.3, 0, Math.PI * 2);
    hctx.fill();

    hctx.restore();
    return half;
  }

  return { whole, half1: createHalf(false), half2: createHalf(true) };
}

// -------------------------------------------------------------
// Banana Procedural Texture
// -------------------------------------------------------------
export function createBananaTextures(): { whole: HTMLCanvasElement; half1: HTMLCanvasElement; half2: HTMLCanvasElement } {
  const size = 120;
  const center = size / 2;

  const whole = createCanvas(size, size);
  const ctx = whole.getContext('2d')!;

  ctx.save();
  ctx.translate(center, center);
  ctx.rotate(-Math.PI / 4);

  // Curved banana shape
  ctx.beginPath();
  ctx.moveTo(-45, 0);
  ctx.bezierCurveTo(-20, -32, 20, -32, 45, 0);
  ctx.bezierCurveTo(20, -14, -20, -14, -45, 0);
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, -30, 0, 0);
  grad.addColorStop(0, '#fef08a');
  grad.addColorStop(0.5, '#eab308');
  grad.addColorStop(1, '#ca8a04');
  ctx.fillStyle = grad;
  ctx.fill();

  // Stem and tip
  ctx.fillStyle = '#65a30d';
  ctx.fillRect(-48, -2, 6, 4);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(43, -2, 5, 4);

  ctx.restore();

  function createHalf(flip: boolean): HTMLCanvasElement {
    const half = createCanvas(size, size);
    const hctx = half.getContext('2d')!;
    hctx.save();
    hctx.translate(center, center);
    if (flip) hctx.scale(-1, 1);

    // Half cut banana
    hctx.beginPath();
    hctx.moveTo(0, 0);
    hctx.bezierCurveTo(20, -28, 38, -18, 45, 0);
    hctx.bezierCurveTo(25, -6, 10, -4, 0, 0);
    hctx.closePath();
    hctx.fillStyle = '#eab308';
    hctx.fill();

    // Pulp cross section
    hctx.beginPath();
    hctx.ellipse(0, 0, 6, 12, 0, 0, Math.PI * 2);
    hctx.fillStyle = '#fef9c3';
    hctx.fill();

    hctx.restore();
    return half;
  }

  return { whole, half1: createHalf(false), half2: createHalf(true) };
}

// -------------------------------------------------------------
// Strawberry Procedural Texture
// -------------------------------------------------------------
export function createStrawberryTextures(): { whole: HTMLCanvasElement; half1: HTMLCanvasElement; half2: HTMLCanvasElement } {
  const size = 96;
  const center = size / 2;
  const radius = 30;

  const whole = createCanvas(size, size);
  const ctx = whole.getContext('2d')!;

  // Heart-berry shape
  ctx.save();
  ctx.translate(center, center - 4);
  ctx.beginPath();
  ctx.moveTo(0, radius + 4);
  ctx.bezierCurveTo(-radius, radius * 0.4, -radius * 0.9, -radius * 0.7, 0, -radius * 0.7);
  ctx.bezierCurveTo(radius * 0.9, -radius * 0.7, radius, radius * 0.4, 0, radius + 4);
  ctx.closePath();

  const grad = ctx.createRadialGradient(-6, -6, 4, 0, 0, radius);
  grad.addColorStop(0, '#fb7185');
  grad.addColorStop(0.6, '#e11d48');
  grad.addColorStop(1, '#9f1239');
  ctx.fillStyle = grad;
  ctx.fill();

  // Seeds
  ctx.fillStyle = '#fef08a';
  for (let r = 8; r < radius; r += 7) {
    const count = Math.floor(r * 0.35);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * r * 0.6, Math.sin(a) * r, 1.2, 0.8, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Green leaves cap
  ctx.fillStyle = '#16a34a';
  for (let a = -0.8; a <= 0.8; a += 0.4) {
    ctx.beginPath();
    ctx.ellipse(Math.sin(a) * 12, -radius * 0.7, 8, 3, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  function createHalf(flip: boolean): HTMLCanvasElement {
    const half = createCanvas(size, size);
    const hctx = half.getContext('2d')!;
    hctx.save();
    hctx.translate(center, center);
    if (flip) hctx.scale(1, -1);

    hctx.beginPath();
    hctx.arc(0, 0, radius, 0, Math.PI, false);
    hctx.closePath();
    hctx.fillStyle = '#e11d48';
    hctx.fill();

    // Inner pink flesh
    hctx.beginPath();
    hctx.arc(0, 0, radius - 4, 0, Math.PI, false);
    hctx.closePath();
    hctx.fillStyle = '#fda4af';
    hctx.fill();

    // Core
    hctx.beginPath();
    hctx.ellipse(0, 6, 6, 12, 0, 0, Math.PI);
    hctx.fillStyle = '#ffffff';
    hctx.fill();

    hctx.restore();
    return half;
  }

  return { whole, half1: createHalf(false), half2: createHalf(true) };
}

// -------------------------------------------------------------
// Coconut Procedural Texture
// -------------------------------------------------------------
export function createCoconutTextures(): { whole: HTMLCanvasElement; half1: HTMLCanvasElement; half2: HTMLCanvasElement } {
  const size = 110;
  const radius = 40;
  const center = size / 2;

  const whole = createCanvas(size, size);
  const ctx = whole.getContext('2d')!;

  const grad = ctx.createRadialGradient(center - 10, center - 10, 6, center, center, radius);
  grad.addColorStop(0, '#92400e');
  grad.addColorStop(0.7, '#78350f');
  grad.addColorStop(1, '#451a03');

  ctx.beginPath();
  ctx.arc(center, center, radius, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  // Hairy husk details
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r1 = radius - 4;
    const r2 = radius + 3;
    ctx.beginPath();
    ctx.moveTo(center + Math.cos(a) * r1, center + Math.sin(a) * r1);
    ctx.lineTo(center + Math.cos(a) * r2, center + Math.sin(a) * r2);
    ctx.stroke();
  }

  // 3 eye spots
  ctx.fillStyle = '#291002';
  [-6, 6].forEach(x => {
    ctx.beginPath();
    ctx.arc(center + x, center - 10, 3, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.beginPath();
  ctx.arc(center, center - 4, 3, 0, Math.PI * 2);
  ctx.fill();

  function createHalf(flip: boolean): HTMLCanvasElement {
    const half = createCanvas(size, size);
    const hctx = half.getContext('2d')!;
    hctx.save();
    hctx.translate(center, center);
    if (flip) hctx.scale(1, -1);

    // Brown shell
    hctx.beginPath();
    hctx.arc(0, 0, radius, 0, Math.PI, false);
    hctx.closePath();
    hctx.fillStyle = '#78350f';
    hctx.fill();

    // White coconut meat
    hctx.beginPath();
    hctx.arc(0, 0, radius - 5, 0, Math.PI, false);
    hctx.closePath();
    hctx.fillStyle = '#ffffff';
    hctx.fill();

    // Hollow center
    hctx.beginPath();
    hctx.arc(0, 0, radius - 14, 0, Math.PI, false);
    hctx.closePath();
    hctx.fillStyle = '#f1f5f9';
    hctx.fill();

    hctx.restore();
    return half;
  }

  return { whole, half1: createHalf(false), half2: createHalf(true) };
}

// -------------------------------------------------------------
// Kiwi Procedural Texture
// -------------------------------------------------------------
export function createKiwiTextures(): { whole: HTMLCanvasElement; half1: HTMLCanvasElement; half2: HTMLCanvasElement } {
  const size = 96;
  const radius = 32;
  const center = size / 2;

  const whole = createCanvas(size, size);
  const ctx = whole.getContext('2d')!;

  const grad = ctx.createRadialGradient(center - 8, center - 8, 4, center, center, radius);
  grad.addColorStop(0, '#a16207');
  grad.addColorStop(0.7, '#713f12');
  grad.addColorStop(1, '#422006');

  ctx.beginPath();
  ctx.arc(center, center, radius, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  function createHalf(flip: boolean): HTMLCanvasElement {
    const half = createCanvas(size, size);
    const hctx = half.getContext('2d')!;
    hctx.save();
    hctx.translate(center, center);
    if (flip) hctx.scale(1, -1);

    // Brown fuzzy skin
    hctx.beginPath();
    hctx.arc(0, 0, radius, 0, Math.PI, false);
    hctx.closePath();
    hctx.fillStyle = '#713f12';
    hctx.fill();

    // Bright green interior
    hctx.beginPath();
    hctx.arc(0, 0, radius - 3, 0, Math.PI, false);
    hctx.closePath();
    hctx.fillStyle = '#84cc16';
    hctx.fill();

    // Creamy center
    hctx.beginPath();
    hctx.ellipse(0, 2, 6, 10, 0, 0, Math.PI);
    hctx.fillStyle = '#fef08a';
    hctx.fill();

    // Tiny black kiwi seeds
    hctx.fillStyle = '#0f172a';
    for (let a = 0.3; a <= 2.8; a += 0.25) {
      const sx = Math.cos(a) * 14;
      const sy = Math.sin(a) * 14;
      hctx.beginPath();
      hctx.arc(sx, sy, 1.2, 0, Math.PI * 2);
      hctx.fill();
    }

    hctx.restore();
    return half;
  }

  return { whole, half1: createHalf(false), half2: createHalf(true) };
}

// -------------------------------------------------------------
// Pineapple Procedural Texture
// -------------------------------------------------------------
export function createPineappleTextures(): { whole: HTMLCanvasElement; half1: HTMLCanvasElement; half2: HTMLCanvasElement } {
  const size = 130;
  const radius = 48;
  const center = size / 2;

  const whole = createCanvas(size, size);
  const ctx = whole.getContext('2d')!;

  // Body
  const grad = ctx.createRadialGradient(center - 10, center, 8, center, center, radius);
  grad.addColorStop(0, '#fde047');
  grad.addColorStop(0.6, '#eab308');
  grad.addColorStop(1, '#854d0e');

  ctx.beginPath();
  ctx.ellipse(center, center + 6, radius * 0.8, radius, 0, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  // Diamond grid lines
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(center, center + 6, radius * 0.8, radius, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = '#713f12';
  ctx.lineWidth = 2;
  for (let x = -60; x <= 60; x += 14) {
    ctx.beginPath();
    ctx.moveTo(center + x - 30, center - 50);
    ctx.lineTo(center + x + 30, center + 50);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(center + x + 30, center - 50);
    ctx.lineTo(center + x - 30, center + 50);
    ctx.stroke();
  }
  ctx.restore();

  // Crown spiky leaves
  ctx.fillStyle = '#15803d';
  for (let a = -0.6; a <= 0.6; a += 0.3) {
    ctx.beginPath();
    ctx.moveTo(center, center - radius + 15);
    ctx.lineTo(center + Math.sin(a) * 24, center - radius - 18);
    ctx.lineTo(center + Math.sin(a + 0.15) * 10, center - radius + 5);
    ctx.closePath();
    ctx.fill();
  }

  function createHalf(flip: boolean): HTMLCanvasElement {
    const half = createCanvas(size, size);
    const hctx = half.getContext('2d')!;
    hctx.save();
    hctx.translate(center, center);
    if (flip) hctx.scale(1, -1);

    // Shell
    hctx.beginPath();
    hctx.arc(0, 0, radius, 0, Math.PI, false);
    hctx.closePath();
    hctx.fillStyle = '#a16207';
    hctx.fill();

    // Golden yellow flesh
    hctx.beginPath();
    hctx.arc(0, 0, radius - 4, 0, Math.PI, false);
    hctx.closePath();
    hctx.fillStyle = '#fde047';
    hctx.fill();

    // Fibrous core
    hctx.beginPath();
    hctx.arc(0, 0, radius * 0.35, 0, Math.PI, false);
    hctx.closePath();
    hctx.fillStyle = '#fef08a';
    hctx.fill();

    hctx.restore();
    return half;
  }

  return { whole, half1: createHalf(false), half2: createHalf(true) };
}

// -------------------------------------------------------------
// Bomb Procedural Texture
// -------------------------------------------------------------
export function createBombTextures(): { whole: HTMLCanvasElement; spark: HTMLCanvasElement; explosion: HTMLCanvasElement } {
  const size = 110;
  const radius = 38;
  const center = size / 2;

  // Whole Bomb
  const whole = createCanvas(size, size);
  const ctx = whole.getContext('2d')!;

  // Bomb sphere gradient (dark metallic graphite)
  const grad = ctx.createRadialGradient(center - 12, center - 12, 4, center, center, radius);
  grad.addColorStop(0, '#475569');
  grad.addColorStop(0.4, '#1e293b');
  grad.addColorStop(0.9, '#0f172a');
  grad.addColorStop(1, '#020617');

  ctx.beginPath();
  ctx.arc(center, center, radius, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  // Specular high gloss highlight
  ctx.beginPath();
  ctx.ellipse(center - 14, center - 14, 10, 5, -Math.PI / 4, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.fill();

  // Metallic fuse cap / collar
  ctx.fillStyle = '#b45309';
  ctx.fillRect(center - 8, center - radius - 4, 16, 7);
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(center - 8, center - radius - 4, 16, 7);

  // Curved rope fuse
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(center, center - radius - 4);
  ctx.quadraticCurveTo(center + 14, center - radius - 14, center + 8, center - radius - 22);
  ctx.stroke();

  // Fuse tip burning orange glow
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.arc(center + 8, center - radius - 22, 4, 0, Math.PI * 2);
  ctx.fill();

  // Spark particle
  const spark = createCanvas(32, 32);
  const sctx = spark.getContext('2d')!;
  const sCenter = 16;
  const sGrad = sctx.createRadialGradient(sCenter, sCenter, 1, sCenter, sCenter, 14);
  sGrad.addColorStop(0, '#ffffff');
  sGrad.addColorStop(0.3, '#fef08a');
  sGrad.addColorStop(0.7, '#f97316');
  sGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
  sctx.fillStyle = sGrad;
  sctx.beginPath();
  sctx.arc(sCenter, sCenter, 14, 0, Math.PI * 2);
  sctx.fill();

  // Explosion flash
  const explosion = createCanvas(180, 180);
  const ectx = explosion.getContext('2d')!;
  const eCenter = 90;
  const eGrad = ectx.createRadialGradient(eCenter, eCenter, 10, eCenter, eCenter, 80);
  eGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  eGrad.addColorStop(0.2, 'rgba(254, 240, 138, 0.95)');
  eGrad.addColorStop(0.5, 'rgba(249, 115, 22, 0.8)');
  eGrad.addColorStop(0.8, 'rgba(239, 68, 68, 0.4)');
  eGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ectx.fillStyle = eGrad;
  ectx.beginPath();
  ectx.arc(eCenter, eCenter, 80, 0, Math.PI * 2);
  ectx.fill();

  return { whole, spark, explosion };
}

// -------------------------------------------------------------
// Juice Splatter Particles
// -------------------------------------------------------------
export function createParticleTextures(): Record<string, HTMLCanvasElement> {
  const textures: Record<string, HTMLCanvasElement> = {};

  // Generic juice droplet
  const droplet = createCanvas(16, 16);
  const dctx = droplet.getContext('2d')!;
  dctx.fillStyle = '#ffffff';
  dctx.beginPath();
  dctx.arc(8, 8, 7, 0, Math.PI * 2);
  dctx.fill();
  textures['particle_droplet'] = droplet;

  // Blade spark
  const bladeGlow = createCanvas(24, 24);
  const bctx = bladeGlow.getContext('2d')!;
  const bGrad = bctx.createRadialGradient(12, 12, 1, 12, 12, 11);
  bGrad.addColorStop(0, '#ffffff');
  bGrad.addColorStop(0.5, '#67e8f9');
  bGrad.addColorStop(1, 'rgba(6, 182, 212, 0)');
  bctx.fillStyle = bGrad;
  bctx.beginPath();
  bctx.arc(12, 12, 11, 0, Math.PI * 2);
  bctx.fill();
  textures['blade_particle'] = bladeGlow;

  return textures;
}
