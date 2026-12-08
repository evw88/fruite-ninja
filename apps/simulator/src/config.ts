import { FruitKind } from './types';

export const GAME_CONFIG = {
  width: 1280,
  height: 720,
  gravity: 880, // px / s^2 downward acceleration
  maxMissed: 3,
  
  // Spawner tuning
  minSpawnInterval: 1200, // ms
  maxSpawnInterval: 2400, // ms
  bombProbability: 0.22,  // 22% chance per throw item
  minGroupSize: 1,
  maxGroupSize: 3,

  // Velocity ranges for throw from bottom (y = 740)
  throwVxMin: -260,
  throwVxMax: 260,
  throwVyMin: -960,
  throwVyMax: -780,

  // Rotational velocity range (rad / s)
  angularVelocityMin: -4.0,
  angularVelocityMax: 4.0,

  // Sliced fruit separation impulse
  sliceImpulseSpeed: 180,
  sliceAngularImpulse: 6.0,

  // Blade trail tuning
  bladeTrailLength: 12,
  bladeMinCutSpeed: 80, // min px distance / interval to register a cut

  // Fruit definition properties
  fruits: {
    watermelon: {
      radius: 46,
      score: 1,
      color: '#22c55e',
      juiceColor: '#ef4444',
      name: 'Watermelon'
    },
    orange: {
      radius: 36,
      score: 1,
      color: '#f97316',
      juiceColor: '#fb923c',
      name: 'Orange'
    },
    apple: {
      radius: 34,
      score: 1,
      color: '#dc2626',
      juiceColor: '#fecaca',
      name: 'Apple'
    },
    banana: {
      radius: 38,
      score: 2,
      color: '#eab308',
      juiceColor: '#fef08a',
      name: 'Banana'
    },
    strawberry: {
      radius: 28,
      score: 2,
      color: '#f43f5e',
      juiceColor: '#fda4af',
      name: 'Strawberry'
    },
    coconut: {
      radius: 40,
      score: 2,
      color: '#78350f',
      juiceColor: '#f8fafc',
      name: 'Coconut'
    },
    kiwi: {
      radius: 30,
      score: 3,
      color: '#65a30d',
      juiceColor: '#84cc16',
      name: 'Kiwi'
    },
    pineapple: {
      radius: 48,
      score: 3,
      color: '#eab308',
      juiceColor: '#fef08a',
      name: 'Pineapple'
    }
  } as Record<FruitKind, { radius: number; score: number; color: string; juiceColor: string; name: string }>,

  bomb: {
    radius: 38,
    color: '#1e293b',
    fuseColor: '#f59e0b',
    sparkColor: '#fbbf24'
  }
};
