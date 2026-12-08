/**
 * Mulberry32 seeded pseudo-random number generator
 * Fast, 32-bit state generator with excellent distribution
 */
export class SeededPRNG {
  private state: number;
  private readonly initialSeed: number;

  constructor(seed: number = Math.floor(Math.random() * 1000000)) {
    this.initialSeed = seed;
    this.state = seed >>> 0;
  }

  public getSeed(): number {
    return this.initialSeed;
  }

  /**
   * Returns a float in [0, 1)
   */
  public next(): number {
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /**
   * Returns float in [min, max)
   */
  public range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  /**
   * Returns integer in [min, max] inclusive
   */
  public int(min: number, max: number): number {
    return Math.floor(this.range(min, max + 1));
  }

  /**
   * Random item from array
   */
  public choice<T>(items: T[]): T {
    return items[this.int(0, items.length - 1)];
  }

  /**
   * Boolean with probability p
   */
  public bool(probability: number = 0.5): boolean {
    return this.next() < probability;
  }

  /**
   * Reset to initial seed
   */
  public reset(): void {
    this.state = this.initialSeed >>> 0;
  }
}
