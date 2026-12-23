/** Seeded chance and even spreads of directions for the light bake. No imports at run time, so a worker loads it as it is. */

/** A small, fast generator (splitmix32). */
export class Random {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0;
  }

  next(): number {
    this.state = (this.state + 0x9e3779b9) >>> 0;
    let z = this.state;
    z = Math.imul(z ^ (z >>> 16), 0x21f0aaad);
    z = Math.imul(z ^ (z >>> 15), 0x735a2d97);
    return ((z ^ (z >>> 15)) >>> 0) / 2 ** 32;
  }
}

/** A uniform random rotation (Shoemake), nine numbers by rows. */
function turn(random: Random): number[] {
  const u = random.next();
  const a = 2 * Math.PI * random.next();
  const b = 2 * Math.PI * random.next();
  const x = Math.sqrt(1 - u) * Math.sin(a);
  const y = Math.sqrt(1 - u) * Math.cos(a);
  const z = Math.sqrt(u) * Math.sin(b);
  const w = Math.sqrt(u) * Math.cos(b);
  return [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
}

/** `rays` even directions over the sphere (Fibonacci), turned as a whole by `seed`. */
export function evenly(rays: number, seed: number): Float32Array {
  const out = new Float32Array(rays * 3);
  const m = turn(new Random(seed));
  for (let i = 0; i < rays; i += 1) {
    const y = 1 - (2 * i + 1) / rays;
    const side = Math.sqrt(1 - y * y);
    const a = i * Math.PI * (3 - Math.sqrt(5));
    const d = [side * Math.cos(a), y, side * Math.sin(a)];
    for (let k = 0; k < 3; k += 1) out[3 * i + k] = (m[3 * k] ?? 0) * (d[0] ?? 0) + (m[3 * k + 1] ?? 0) * (d[1] ?? 0) + (m[3 * k + 2] ?? 0) * (d[2] ?? 0);
  }
  return out;
}
