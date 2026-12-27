/**
 * The medieval galleries' electric light (src/model/lamps.ts), drawn from the same lists: opal lanterns down the long rooms beside the Grand Staircase
 * (docs/research/interior-images.md #182), black tracks with small white spotlights in galleries 304, 306 and 307 (#183, #185), lamps on the piers' cap
 * that light gallery 303's vault, and strips in the wall case behind its screen (#180). Lumens, spacing and aims are estimates.
 */
import type { Lamp } from '../lamps.js';
import type { P3, Pen } from './pen.js';
import { tone } from './pen.js';
import { APSE, onApse, RADIUS } from './building.js';
import { LIT } from './fabric.js';
import { FLOOR, stuff } from './tones.js';

const HIGH = 6.35;
const WARM = '#ffe6c6';

/** The lanterns: where, how high their rims hang over the world's zero, and the chain up to the ceiling. */
export const LANTERNS: readonly (readonly [x: number, z: number])[] = [-37.4, -43.9, -48.5, -53.1, -57.7, -63.4].flatMap((z) => [[-6.9, z], [6.9, z]] as const);
export const LANTERN_Y = FLOOR + 3.55;

type Way = 'x' | 'z';
/** Which way a track runs, its line, its ends, how high it hangs over the floor, and which side its lamps look to (2: by turns). */
const TRACKS: readonly (readonly [way: Way, line: number, from: number, to: number, high: number, side: number])[] = [
  ['z', -6.1, -81.6, -75.9, 5.9, 2], ['z', -6.1, -74.2, -70.4, 5.9, 2], ['z', 6.1, -81.6, -75.9, 5.9, 2], ['z', 6.1, -74.2, -70.4, 5.9, 2],
  ['z', -1.9, -81.4, -75.9, 5.9, 2], ['z', 1.9, -81.4, -75.9, 5.9, 2], ['z', -2.2, -74.2, -70, 5.9, 1], ['z', 2.2, -74.2, -70, 5.9, -1], ['z', 11.3, -81.6, -75.9, 5.9, 2],
  ['x', -103.6, 15.6, 36.8, 5.75, -1], ['x', -98.4, 15.6, 36.8, 5.75, 1], ['x', -101, 16.4, 36.4, 6.1, 2], ['x', -101, 38.6, 47.2, 6.1, 2],
];
const SPACE = 1.9;
const SPOTS: readonly Lamp[] = TRACKS.flatMap(([way, line, from, to, high, side], track) => {
  const count = Math.max(2, Math.round((to - from) / SPACE));
  return Array.from({ length: count }, (_, k): Lamp => {
    const a = from + ((to - from) * (k + 0.5)) / count;
    const out = (side === 2 ? (k % 2 === 0 ? 1 : -1) : side) * (1.5 + 0.6 * ((k * 0.618) % 1));
    const [far, height] = [a + 0.8 * (((k * 0.382) % 1) - 0.5), FLOOR + (k % 3 === 2 ? 2 : 1.2)];
    const aim: P3 = way === 'x' ? [far, height, line + out] : [line + out, height, far];
    const [x, z] = way === 'x' ? [a, line] : [line, a];
    return { x, y: FLOOR + high - 0.2, z, colour: WARM, lumens: track < 9 ? 2100 : 1700, radius: 0.045, aim, angle: 0.5 };
  });
});

/** The lamps on the cap of gallery 303's piers, turned up to its vault. */
const UP: readonly Lamp[] = [-1, 1].flatMap((s) => [-66.1, -61.6, APSE.chord - 0.8].map((z): Lamp => ({
  x: s * 3.58, y: FLOOR + 3.32, z, colour: WARM, lumens: 3000, radius: 0.06,
  aim: [s * 0.6, FLOOR + 6.1, z + (-61.6 - z) * 0.4], angle: 0.8,
})));
/** The strips follow the head of the wall case in the apse. */
const STRIPS: readonly Lamp[] = [-0.72, -0.36, 0, 0.36, 0.72].map((a): Lamp => {
  const [x, z] = onApse(a, RADIUS - 0.32);
  return { x, y: FLOOR + 1.93, z, colour: WARM, lumens: 420, radius: 0.03 };
});

/** A shallow opal light under each bay of the crypt. Positions and output are estimates. */
export const CRYPT_LIGHTS: readonly Lamp[] = [-2.44, 0, 2.44].flatMap((x) => [-48.42, -52.36].map((z): Lamp =>
  ({ x, y: FLOOR + 3.04, z, colour: WARM, lumens: 1850, radius: 0.12 })));

export const MEDIEVAL_LAMPS: readonly Lamp[] = [
  ...CRYPT_LIGHTS,
  ...LANTERNS.map(([x, z]): Lamp => ({ x, y: LANTERN_Y, z, colour: WARM, lumens: 6000, radius: 0.2 })),
  ...SPOTS, ...UP, ...STRIPS,
];

const BLACK = tone('#17181a', 0.5, 0);
const CAN = stuff('#e9e6df', 0.45, 'plaster');
const BRONZE = tone('#89745c', 0.45, 0.55);

/** The tracks on their rods, and a can on a bracket for each lamp with its face alight. */
export function tracks(pen: Pen): void {
  pen.at(null);
  for (const [way, line, from, to, high] of TRACKS) {
    const y = FLOOR + high;
    pen.use(BLACK);
    if (way === 'x') pen.box(from, y, line - 0.02, to, y + 0.04, line + 0.02);
    else pen.box(line - 0.02, y, from, line + 0.02, y + 0.04, to);
    const top = FLOOR + (line < -103 || (way === 'x' && line > -99) ? HIGH - 0.5 : HIGH);
    if (top - y > 0.04) for (const a of [from + 0.2, (from + to) / 2, to - 0.2]) pen.tube(way === 'x' ? [[a, y + 0.03, line], [a, top, line]] : [[line, y + 0.03, a], [line, top, a]], 0.007, 3);
  }
  for (const { x, y, z, aim } of SPOTS) {
    if (!aim) continue;
    const [dx, dy, dz] = [aim[0] - x, aim[1] - y, aim[2] - z];
    const s = 1 / Math.hypot(dx, dy, dz);
    const on = (t: number): P3 => [x + dx * s * t, y + dy * s * t, z + dz * s * t];
    // side × up points towards the work. Wind from side to up, then from the back of the can to the lens.
    const flat = Math.hypot(dx, dz) || 1;
    const [side, up] = [[dz / flat, 0, -dx / flat], [(-dx * dy * s) / flat, flat * s, (-dz * dy * s) / flat]] as const;
    const sides = 8;
    const rim = (k: number, r: number, t: number): P3 => {
      const a = (2 * Math.PI * k) / sides, c = r * Math.cos(a), e = r * Math.sin(a);
      const o = on(t);
      return [o[0] + side[0] * c + up[0] * e, o[1] + up[1] * e, o[2] + side[2] * c + up[2] * e];
    };
    const rear = -0.17;
    pen.use(CAN).skin(sides, 1, (k, j) => rim(k, j === 0 ? 0.042 : 0.05, j === 0 ? rear : 0));
    pen.face(Array.from({ length: sides }, (_, k) => rim(sides - k, 0.042, rear)));
    const pivot = on(rear + 0.01);
    pen.use(BLACK).tube([pivot, [pivot[0], y + 0.22, pivot[2]], [x, y + 0.22, z]], 0.012, 4);
    pen.skin(sides, 1, (k, j) => rim(k, j === 0 ? 0.05 : 0.042, 0));
    pen.use(LIT('#fff0d8', 1)).face(Array.from({ length: sides }, (_, k) => rim(k, 0.042, 0)));
  }
  // In 303 a hanging can pierced the pier cap. Seat a shallow bronze housing in its lip, with the glass facing up.
  for (const { x, y, z } of UP) {
    const back = x + Math.sign(x) * 0.08, front = x - Math.sign(x) * 0.035;
    pen.use(BRONZE).box(Math.min(back, front), y - 0.032, z - 0.08, Math.max(back, front), y - 0.005, z + 0.08, x > 0 ? 'X' : 'x');
    const top = y - 0.002;
    pen.use(LIT('#fff0d8', 1)).face([[x - 0.022, top, z + 0.064], [x + 0.022, top, z + 0.064], [x + 0.022, top, z - 0.064], [x - 0.022, top, z - 0.064]]);
  }
}
