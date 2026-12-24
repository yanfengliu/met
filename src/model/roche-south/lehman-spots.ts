/**
 * The spots of the Lehman Wing: what one is, for the light tracer (../lamps.ts) and for the eye, and how it is drawn. Where they hang and what they light is
 * lehman-lamps.ts's, lehman-lobby-lights.ts's and ../core/vaux-west-lights.ts's.
 */
import type { Lamp } from '../lamps.js';
import type { Fit } from './lehman-fit.js';
import { skin } from './lehman-finish.js';
import type { Skin, V3 } from './lehman-run.js';

/** A museum's picture light, near 3000 K, and the ring's, paler beside the day, where interior-images.md #30's lit wall is a pale gold. */
export const WARM = '#ffe0b4';
export const RING = '#ffeace';

export interface Spot extends Lamp {
  readonly aim: V3;
  readonly angle: number;
  /** Height of the ceiling or beam it hangs from. */
  readonly hung: number;
}

export const spot = (at: V3, aim: V3, lumens: number, angle: number, hung: number, colour = WARM, radius = 0.045): Spot => ({ x: at[0], y: at[1], z: at[2], colour, lumens, radius, aim, angle, hung });

/** What the light tracer needs of a spot. */
export const lampOf = ({ x, y, z, colour, lumens, radius, aim, angle }: Spot): Lamp => ({ x, y, z, colour, lumens, radius, aim, angle });

export const METAL = skin('paint', '#26241f');
export const LENS = skin('glow', '#fff0d8', 2.4);

/** A spot's corners round its beam, 48 mm off. */
const round = (sides: number): readonly (readonly [number, number])[] =>
  Array.from({ length: sides }, (_, k): readonly [number, number] => [0.048 * Math.cos((k * Math.PI * 2) / sides), 0.048 * Math.sin((k * Math.PI * 2) / sides)]);
const FIVE = round(5);

/** A small spot on a stem, its face toward what it lights; `size` is its share of the usual one's, and a large one wants more than five sides. */
export function drawSpot(fit: Fit, { x, y, z, aim, hung }: Pick<Spot, 'x' | 'y' | 'z' | 'aim' | 'hung'>, face: Skin = LENS, size = 1, sides = 5): void {
  const [dx, dy, dz] = [aim[0] - x, aim[1] - y, aim[2] - z];
  const l = Math.hypot(dx, dy, dz);
  const f: V3 = [dx / l, dy / l, dz / l];
  // Two directions across the beam.
  const flat = Math.hypot(f[0], f[2]);
  const u: V3 = flat < 1e-3 ? [1, 0, 0] : [-f[2] / flat, 0, f[0] / flat];
  const v: V3 = [u[1] * f[2] - u[2] * f[1], u[2] * f[0] - u[0] * f[2], u[0] * f[1] - u[1] * f[0]];
  const corners = sides === 5 ? FIVE : round(sides);
  const ring = (along: number): V3[] => corners.map(([c, s]) => [
    x + size * (f[0] * along + u[0] * c + v[0] * s), y + size * (f[1] * along + u[1] * c + v[1] * s), z + size * (f[2] * along + u[2] * c + v[2] * s),
  ]);
  const [near, far] = [ring(0.07), ring(-0.1)];
  const none: readonly [number, number] = [0, 0];
  near.forEach((p, k) => {
    const next = (k + 1) % sides;
    fit.quad(p, near[next] ?? p, far[next] ?? p, far[k] ?? p, METAL, none, none, none, none);
  });
  for (const [rim, skinOf, way] of [[near, face, 1], [far, METAL, -1]] as const) {
    const ids = rim.map((p) => fit.vertex(p, f[0] * way, f[1] * way, f[2] * way, skinOf, 0, 0));
    for (let k = 1; k + 1 < sides; k++) {
      const [a, b, c] = [ids[0] ?? 0, ids[k] ?? 0, ids[k + 1] ?? 0];
      if (way > 0) fit.triangle(a, c, b);
      else fit.triangle(a, b, c);
    }
  }
  fit.plate([0, 1, 2].map((k): readonly [number, number] => [x + 0.011 * Math.sin(k * 2.0944), z + 0.011 * Math.cos(k * 2.0944)]), [], y + 0.02, hung, METAL, METAL, METAL);
}
