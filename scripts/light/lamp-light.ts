/** What the listed lamps (src/model/lamps.ts) give a place, for the light bake: round or in a cone, falling with the square of the distance, stopped by walls. */
import type { Lamp } from '../../src/model/lamps.js';
import type { Random } from './random.js';
import type { Tracer } from './tracer.js';

interface Source { readonly x: number; readonly y: number; readonly z: number; readonly power: readonly [number, number, number]; readonly ax: number; readonly ay: number; readonly az: number; readonly cone: number; readonly near: number; readonly fades: boolean; readonly live: boolean }

const linear = (v: number): number => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

export class LampLight {
  /** After `on`: the light on the surface, over pi. */
  readonly lit = new Float32Array(3);
  private readonly sources: readonly Source[];
  private readonly weights: Float32Array;
  private readonly tracer: Tracer;

  constructor(tracer: Tracer, lamps: readonly Lamp[], gain: number) {
    this.tracer = tracer;
    this.weights = new Float32Array(lamps.length);
    this.sources = lamps.map((lamp) => {
      const n = parseInt(lamp.colour.slice(1), 16);
      const [r, g, b] = [linear((n >> 16) / 255), linear(((n >> 8) & 255) / 255), linear((n & 255) / 255)];
      const cone = lamp.aim === undefined ? -1 : Math.cos(lamp.angle ?? 0.6);
      // Candelas from lumens over the solid angle lit; one unit is 10,000 lux.
      const candela = (lamp.lumens / (2 * Math.PI * (1 - cone)) / 10_000) * gain / (0.2126 * r + 0.7152 * g + 0.0722 * b);
      const to = lamp.aim ?? [lamp.x, lamp.y - 1, lamp.z];
      const d = Math.hypot(to[0] - lamp.x, to[1] - lamp.y, to[2] - lamp.z) || 1;
      return {
        x: lamp.x, y: lamp.y, z: lamp.z, power: [candela * r, candela * g, candela * b],
        ax: (to[0] - lamp.x) / d, ay: (to[1] - lamp.y) / d, az: (to[2] - lamp.z) / d, cone, near: Math.max(0.3, lamp.radius * 2), fades: lamp.fades === true, live: lamp.live === true,
      };
    });
  }

  /** Into `lit`, the light on (x, y, z) facing the normal; with many lamps in reach, three drawn by how much each could give. */
  on(x: number, y: number, z: number, nx: number, ny: number, nz: number, random: Random): void {
    const { lit, sources, weights, tracer } = this;
    lit.fill(0);
    let total = 0;
    let count = 0;
    sources.forEach((s, i) => {
      const r = reach(s, x, y, z);
      const cosine = r.dx * nx + r.dy * ny + r.dz * nz;
      const w = cosine > 0 && r.d < 60 ? r.at * cosine * s.power[1] : 0;
      weights[i] = w;
      if (w > 0) count += 1;
      total += w;
    });
    if (total <= 0) return;
    const one = (i: number, scale: number): void => {
      const s = sources[i];
      if (s === undefined) return;
      const r = reach(s, x, y, z);
      if (!tracer.clear(x, y, z, r.dx, r.dy, r.dz, r.d - s.near * 0.75)) return;
      const e = (r.at * Math.max(0, r.dx * nx + r.dy * ny + r.dz * nz) * scale) / Math.PI;
      for (let c = 0; c < 3; c += 1) lit[c] = (lit[c] ?? 0) + e * (s.power[c] ?? 0) * (tracer.tint[c] ?? 0);
    };
    if (count <= 3) {
      sources.forEach((_, i) => { if ((weights[i] ?? 0) > 0) one(i, 1); });
      return;
    }
    for (let k = 0; k < 3; k += 1) {
      let pick = random.next() * total;
      for (let i = 0; i < sources.length; i += 1) {
        const w = weights[i] ?? 0;
        pick -= w;
        if (w > 0 && pick <= 0) {
          one(i, total / w / 3);
          break;
        }
      }
    }
  }

  /** The lamps themselves as (x, y, z) sees them: the mean radiance each brings, and from where. Not those whose light the page draws itself. */
  seenFrom(x: number, y: number, z: number, put: (r: number, g: number, b: number, dx: number, dy: number, dz: number) => void): void {
    const { sources, tracer } = this;
    for (const s of sources) {
      if (s.live) continue;
      const r = reach(s, x, y, z);
      if (r.d > 60 || r.at <= 0) continue;
      if (!tracer.clear(x, y, z, r.dx, r.dy, r.dz, r.d - s.near * 0.75)) continue;
      const e = r.at / (4 * Math.PI);
      put(s.power[0] * e * (tracer.tint[0] ?? 0), s.power[1] * e * (tracer.tint[1] ?? 0), s.power[2] * e * (tracer.tint[2] ?? 0), r.dx, r.dy, r.dz);
    }
  }
}

/** How much of a source reaches (x, y, z), before walls, and the way to it. */
function reach(s: Source, x: number, y: number, z: number): { d: number; dx: number; dy: number; dz: number; at: number } {
  const dx = s.x - x;
  const dy = s.y - y;
  const dz = s.z - z;
  const d = Math.max(1e-3, Math.hypot(dx, dy, dz));
  const u = 1 / d;
  let at = 1 / Math.max(d * d, s.near * s.near);
  if (s.cone > -1) {
    const c = -(dx * s.ax + dy * s.ay + dz * s.az) * u;
    if (s.fades) at *= 2.5 * Math.min(1, Math.max(0, (c - s.cone) / (1 - s.cone))) ** 1.5;
    else {
      const t = Math.min(1, Math.max(0, (c - s.cone) / Math.max(0.02, (1 - s.cone) * 0.35)));
      at *= t * t * (3 - 2 * t);
    }
  }
  return { d, dx: dx * u, dy: dy * u, dz: dz * u, at };
}
