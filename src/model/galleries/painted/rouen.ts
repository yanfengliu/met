/** Claude Monet, Rouen Cathedral: The Portal (Sunlight), 1894, 30.95.250.
 * A study in broken strokes of warm limestone and cool reflected light. The arch and its pointed gable overlap the rose.
 */
import { drift, held, mixed, rgb } from './easel.js';
import type { Easel, Rgb, V2 } from './easel.js';

const gold = rgb('#e8b56e'), sun = rgb('#ffe1a1'), chalk = rgb('#fff3cf'), blush = rgb('#df9a79');
const lilac = rgb('#b2a4bd'), blue = rgb('#7288b0'), slate = rgb('#696689'), dusk = rgb('#61526b');

/** The bays narrow towards the top. Let the long lines lean together and the eye follow the stone up out of the frame. */
export function rouen(e: Easel): void {
  const point = (x: number, y: number): V2 => [e.a * (x + (y - 0.78) * (0.041 + 0.125 * (x - 0.48))), y + (x - 0.5) * (0.125 * y - 0.105)];
  const map = (path: readonly V2[]): V2[] => path.map(([x, y]) => point(x, y));
  const shape = (path: readonly V2[], c: Rgb, a = 1): void => { e.shape(map(path), c, a); };
  const line = (path: readonly V2[], w: number, c: Rgb, a = 1): void => { e.line(map(path), w, c, a); };
  const stroke = (x: number, y: number, h: number, w: number, c: Rgb, a = 1): void => {
    e.dab(...point(x, y), e.near(1.54, 0.22), h, w, c, a);
  };
  const row = (x0: number, x1: number, y: number, w: number, c: Rgb): void => {
    line([[x0, y], [x1, y]], w, c, 0.8);
    for (let x = x0; x < x1; x += 0.022) stroke(x, y + e.near(0, 0.007), 0.014, 0.007, e.about(c, 0.1), 0.8);
  };

  // Sky through the crown of the façade. The near tower runs off the right edge.
  e.wash(rgb('#558dc4'), rgb('#bed0dc'), 0.11, 2.5, 0, 0.32);
  e.dabs(150, e.in(0, 0, e.a, 0.19), (x, y) => e.about(e.seen(x, y), 0.07), 0.03, 0.013, -0.45);
  e.shape(map([[-0.1, 0.16], [0.13, 0.12], [0.2, 0.04], [0.29, 0.15], [0.48, 0.085], [0.7, 0.14], [0.8, 0.025],
    [0.87, 0.095], [0.94, -0.1], [1.12, -0.1], [1.12, 1], [-0.1, 1]]),
    (x, y) => mixed(rgb('#f6d69b'), rgb('#a88387'), held(0.15 + 0.55 * y + 0.46 * drift(x, y, 1.6))));
  for (const x of [0.13, 0.22, 0.25, 0.666, 0.72, 0.835, 0.92]) {
    const y = e.near(0.025, 0.06);
    line([[x, 0.18], [x - 0.008, y]], 0.025, gold);
    line([[x, 0.19], [x + 0.005, y - 0.026]], 0.011, chalk);
    for (let i = 0; i < 12; i++) stroke(e.near(x, 0.019), e.near(y + 0.07, 0.058), 0.034, 0.009, e.of([chalk, sun, lilac]));
  }
  for (const [x, top, w] of [[0.04, 0.15, 0.18], [0.5, 0.16, 0.49], [0.92, 0.08, 0.28]] as const) {
    row(x - w / 2, x + w / 2, top, 0.024, chalk);
    for (let u = x - w / 2; u < x + w / 2; u += 0.035) {
      const high = e.near(0.065, 0.015);
      stroke(u, top + 0.04, high, 0.015, e.of([lilac, slate, blue]));
      stroke(u + 0.011, top + 0.04, high + 0.024, 0.01, sun);
      stroke(u, top - 0.016, e.near(0.036, 0.026), 0.009, chalk);
    }
    row(x - w / 2, x + w / 2, top + 0.084, 0.014, gold);
  }

  // The rose is glimpsed through warm tracery, with deeper openings in the stone on either side.
  const centre = 0.476;
  const spoke = (angle: number, r: number): V2 => [centre + 0.195 * r * Math.cos(angle), 0.365 + 0.123 * r * Math.sin(angle)];
  for (const [r, c] of [[1.18, gold], [1.07, blue], [0.99, sun], [0.9, slate], [0.73, lilac], [0.59, blue]] as const) {
    shape(Array.from({ length: 24 }, (_, k) => spoke(Math.PI * k / 12, r)), c, 0.9);
  }
  for (let k = 0; k < 14; k++) {
    const a = Math.PI * k / 7;
    line([spoke(a, 0.25), spoke(a - 0.04, 0.65), spoke(a, 0.96)], 0.009, e.of([blush, sun, chalk]), 0.87);
    line([spoke(a, 0.67), spoke(a + 0.2, 0.83), spoke(a + 0.45, 0.65)], 0.006, gold, 0.8);
  }
  for (const x of [0.065, 0.91]) {
    for (let i = -2; i <= 2; i++) {
      const u = x + 0.045 * i;
      line([[u - 0.015, 0.58], [u - 0.015, 0.36], [u, 0.31], [u + 0.012, 0.54]], 0.019, i % 2 ? blue : lilac, 0.9);
      line([[u + 0.011, 0.32], [u + 0.02, 0.58]], 0.012, sun);
    }
    row(x - 0.14, x + 0.14, 0.48, 0.017, gold);
    row(x - 0.15, x + 0.15, 0.494, 0.009, lilac);
  }

  const doorway = (x: number, w: number, peak: number, foot: number): void => {
    const h = foot - peak;
    const at = (u: number, v: number): V2 => [x + w * u, peak + h * v];
    // The steep gable cuts across the lower spokes of the rose.
    shape([at(-1, 0.44), at(0, -0.32), at(1, 0.44)], blush);
    for (let i = -3; i <= 3; i++) {
      const v = -0.205 + Math.abs(i) * 0.068;
      line([at(i * 0.101, v), at(i * 0.123, 0.16)], 0.012, e.of([lilac, slate, blue]), 0.86);
      line([at(i * 0.101 + 0.039, v), at(i * 0.123 + 0.039, 0.16)], 0.006, sun, 0.8);
    }
    for (const s of [-1, 1]) {
      line([at(0, -0.32), at(s, 0.44)], 0.028, s < 0 ? gold : sun);
      for (let i = 0; i < 18; i++) {
        const t = i / 18;
        const [u, v] = at(s * t, -0.32 + 0.76 * t);
        stroke(u, v, e.near(0.038, 0.02), 0.011, e.of([gold, sun, chalk]));
      }
    }
    for (const [r, c] of [[1, gold], [0.93, lilac], [0.85, blush], [0.77, blue], [0.68, slate], [0.56, dusk]] as const) {
      const arch = (s: number): V2[] => [at(s * r, 1), at(s * r, 0.57), at(s * r * 0.88, 0.36 + 0.3 * (1 - r)),
        at(s * r * 0.61, 0.2 + 0.42 * (1 - r)), at(0, 0.51 * (1 - r))];
      e.shape(map([...arch(-1), ...arch(1).reverse().slice(1)]), (u, v) =>
        mixed(c, u < x * e.a ? blue : lilac, held(0.14 + 0.33 * drift(u, v, 3.5) + 0.15 * (1 - v))));
      line(arch(1), 0.012, mixed(c, gold, 0.55), 0.77);
    }
    shape([at(-0.48, 0.6), at(0.47, 0.61), at(0.49, 1), at(-0.48, 1)], rgb('#663f45'), 0.68);
    line([at(-0.52, 0.57), at(0.52, 0.58)], 0.015, lilac);
    line([at(-0.53, 0.6), at(0.51, 0.61)], 0.008, rgb('#473f63'), 0.86);
    line([at(0, 0.6), at(0.02, 1)], 0.021, blue);
    line([at(0, 0.65), at(0, 0.91)], 0.006, lilac);
    for (let i = 0; i < 50; i++) {
      const u = e.near(0, 0.41), v = e.near(0.465, 0.09) + 0.1 * Math.abs(u);
      const p = at(u, v);
      stroke(p[0], p[1], e.near(0.015, 0.009), 0.009, e.of([blush, lilac, blue, slate]), 0.46);
    }
    for (const side of [-1, 1]) for (let k = 0; k < 40; k++) {
      const [u, v] = at(side * e.near(0.78, 0.2), e.near(0.77, 0.21));
      stroke(u, v, e.near(0.04, 0.022), 0.009, e.of([blue, lilac, blush, gold]), 0.76);
    }
    for (const side of [-1, 1]) {
      for (let j = 0; j < 22; j++) {
        const t = j / 21, k = Math.sin(t * Math.PI / 2);
        const [u, v] = at(side * (0.78 * k + e.near(0, 0.035)), 0.12 + t * 0.39);
        stroke(u, v, e.near(0.016, 0.008), 0.007, side > 0 ? sun : lilac, 0.7);
      }
    }
  };
  doorway(0.016, 0.147, 0.604, 0.946);
  doorway(0.989, 0.162, 0.569, 0.965);
  doorway(centre, 0.254, 0.492, 0.962);

  // On the buttresses the planes catching the sun keep breaking through the half tones.
  for (const [x, top, width] of [[0.18, 0.04, 0.09], [0.28, 0.12, 0.048], [0.744, 0.085, 0.063], [0.818, -0.04, 0.084]] as const) {
    shape([[x - width * 0.68, 0.946], [x - width * 0.53, top + 0.11], [x, top], [x + width * 0.64, top + 0.11], [x + width * 0.74, 0.953]], gold);
    line([[x - width * 0.5, top + 0.085], [x - width * 0.45, 0.931]], width * 0.25, lilac);
    for (let i = 0; i < 95; i++) {
      const y = top + (0.95 - top) * e.r(), u = e.near(0, 0.55);
      stroke(x + width * u, y + 0.065 * Math.abs(u), e.near(0.058, 0.035), e.near(0.011, 0.004), e.of(u < -0.22 ? [blush, lilac, blue] : [gold, sun, chalk]), 0.84);
    }
    for (const y of [0.253, 0.442, 0.603, 0.737, 0.883]) row(x - width * 0.63, x + width * 0.7, y, 0.012, sun);
  }
  shape([[-0.12, 0.94], [1.12, 0.971], [1.12, 1.1], [-0.12, 1.1]], rgb('#d6b7a0'));
  row(0.23, 0.72, 0.952, 0.01, lilac);
  e.dabs(130, e.in(0, 0.949, e.a, 1), () => e.of([lilac, blush, gold, sun]), 0.036, 0.01, 0.04, 0.62);
  for (const x of [0.075, 0.13, 0.148, 0.273, 0.59]) stroke(x, 0.941, e.near(0.035, 0.012), 0.009, slate);
  // Flecks of warm light across the carvings and the cooler reflections in the deep recesses.
  e.dabs(1450, e.in(0, 0.1, e.a, 0.945), (x, y) => {
    const c = e.seen(x, y), t = (c[0] + c[1]) / 2;
    const fleck = t > 0.68 ? e.of([sun, chalk, gold, blush, lilac]) : e.of([lilac, slate, blue, blush]);
    return mixed(c, fleck, e.near(0.52, 0.31));
  }, 0.024, 0.009, () => e.near(1.2, 0.7));
  e.brush(1700, 0.027, 0.012, 0.072, 0.77);
  e.dabs(2100, e.in(0, 0, e.a, 1), (x, y) => e.about(e.seen(x, y), 0.13), 0.019, 0.008, 1.24, 0.83);
  for (let k = 0; k < 700; k++) {
    const x = e.a * e.r(), y = e.near(0.48, 0.46), c = e.seen(x, y);
    const light = held(0.5 + (c[0] - 0.7) * 2.2 + drift(x, y, 2.7) * 0.34);
    const tint = light > 0.55 ? e.of([sun, chalk, blush]) : e.of([slate, blue, lilac]);
    e.dab(x, y, e.near(1.13, 0.94), 0.017, 0.006, tint, e.near(0.45, 0.27));
  }
}
