/**
 * Suits of European armour as they stand on their mounts, with nobody in them, after the museum's own pictures of 35372, 22986, 23205, 27790, 24937 and 24931.
 * A man's own measures in metres, the helmet's crown at about 1.75; ./work.ts brings them to the record's. Eastern ones are in ./laced.ts. Worker-safe.
 */
import { cross, dist, dot, I3, mad, mix, norm, smooth, sub } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import { Brush, vine } from './brush.js';
import type { Cast, Paint, Turned } from './cast.js';
import { lit, painted, paintOf } from './palette.js';
import { paintsOf } from './work.js';
import type { Maker } from './work.js';

const TAU = 2 * Math.PI, DARK = painted('#1f1c1b', '#12100f', 0.85), LEATHER = painted('#5a3826', '#2e1c13', 0.6), STAND = painted('#8d8d8b', '#6a6a68', 0.6);
const SIDES = [-1, 1] as const;
/** Sections of a hollow body: height, half its width, how far its front and its back reach. */
export type Loft = readonly (readonly [y: number, x: number, front: number, back: number])[];

/** A smooth reading of a loft at a share of its rows. */
export function loft(at: Loft, t: number, a: number, out = 0): V3 {
  const x = Math.max(0, Math.min(1, t)) * (at.length - 1), n = Math.min(at.length - 2, Math.floor(x)), f = x - n, v = (m: number, k: 0 | 1 | 2 | 3): number => at[Math.min(at.length - 1, Math.max(0, m))]?.[k] ?? 0;
  const read = (k: 0 | 1 | 2 | 3): number => { const p = v(n, k), q = v(n + 1, k), l = (q - v(n - 1, k)) / 2, r = (v(n + 2, k) - p) / 2; return p + f * (l + f * (3 * (q - p) - 2 * l - r + f * (2 * (p - q) + l + r))); };
  const c = Math.cos(a), s = Math.sin(a);
  return [(Math.max(0, read(1)) + out) * s, read(0), (Math.max(0, read(c > 0 ? 2 : 3)) + out) * c];
}
/** Builds along the way from `a` to `b`: its foot at `a`, its front toward `front`. */
export function along(cast: Cast, a: V3, b: V3, front: V3, build: (long: number) => void): void {
  const y = norm(sub(b, a)), z = norm(mad(front, y, -dot(front, y)));
  cast.put(a, [cross(y, z), y, z], 1, () => { build(dist(a, b)); });
}
/** `n` plates over each other from `y0` up to `y1`, each a hair wider at its lower edge than the foot of the one above. */
export const lames = (n: number, y0: number, y1: number, r0: number, r1: number, lip = 0.004): Turned => Array.from({ length: n }, (_, i): Turned => [[mix(r0, r1, i / n) + lip, mix(y0, y1, i / n), 1], [mix(r0, r1, (i + 1) / n), mix(y0, y1, (i + 1) / n), 1]]).flat();
/** A sheet of `n` plates that hang over each other: `at` gives the place at a share across, a share up and a distance off it. */
export function plates(cast: Cast, n: number, cols: number, lip: number, at: (u: number, v: number, off: number) => V3): void {
  for (let i = 0; i < n; i += 1) {
    const low = i / n - (i > 0 ? 0.12 / n : 0), high = (i + 1) / n;
    cast.grid(2, cols, (a, j) => at(j / (cols - 1), mix(low, high, a), lip * (1 - a)));
    cast.grid(2, cols, (a, j) => at(j / (cols - 1), low, lip * a - 0.002));
  }
}

export const TORSO: Loft = [[0.99, 0.148, 0.12, 0.098], [1.06, 0.15, 0.15, 0.1], [1.14, 0.166, 0.168, 0.118], [1.22, 0.184, 0.166, 0.128], [1.3, 0.19, 0.15, 0.126], [1.37, 0.166, 0.118, 0.11], [1.42, 0.118, 0.088, 0.088], [1.45, 0.09, 0.076, 0.076]];
const SKULL: Loft = [[1.47, 0.08, 0.088, 0.094], [1.53, 0.09, 0.106, 0.11], [1.6, 0.098, 0.118, 0.128], [1.66, 0.092, 0.108, 0.122], [1.7, 0.07, 0.08, 0.096], [1.722, 0.036, 0.04, 0.052], [1.728, 0, 0, 0]];

/**
 * A plate harness on its round foot; `half` is one to the thighs and `upper` one to the hips, on a post. `etched` lays bands of leaves on it, `stripes` gilt
 * stripes with sleeves puffed like cloth, `velvet` covers the trunk in cloth under a collar of mail; `breeches` and `boots` are what it is worn over.
 */
const harness: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'steel'), trim = p.gilt ?? { ...p.skin, hex: lit(p.skin.hex, 0.8) }, cloth = p.cloth ?? painted('#8f2430', '#4a1218', 0.85), upper = w.has('upper'), half = upper || w.has('half'), striped = w.has('stripes'), velvet = w.has('velvet'), etched = !striped && !velvet && (w.has('etched') || p.gilt !== undefined);
  cast.use(p.skin);
  const keel = (a: number, t: number): number => 0.02 * Math.exp(-((a / 0.2) ** 2)) * smooth(1, 0.7, t), body = (t: number, a: number, out = 0): V3 => { const q = loft(TORSO, t, a, out); return [q[0], q[1], q[2] + keel(a, t)]; };
  cast.as(velvet ? cloth : p.skin, () => { cast.lattice(15, 38, (i, j) => { const a = (j / 38) * TAU; return body(i / 14, a > Math.PI ? a - TAU : a); }, { wrap: true }); });
  // Rolled edges at the neck and the waist, and a belt.
  const ring = (t: number, r: number, paint: Paint, out = 0): void => { cast.as(paint, () => { cast.stem(Array.from({ length: 25 }, (_, i) => body(t, (i / 24) * TAU - Math.PI, out)), Array.from({ length: 25 }, () => r), 5, {}, 1); }); };
  ring(1, 0.008, trim);
  ring(0.03, 0.008, velvet ? trim : LEATHER, 0.003);
  if (etched) {
    for (const [mid, wide] of [[0, 0.3], [-0.78, 0.2], [0.78, 0.2]] as const) {
      const b = new Brush(cast, { at: (u, v, off) => body(mix(0.94, 0.06, u), mid * (1 - 0.35 * Math.abs(u - 0.4)) + (v - 0.5) * wide, off), round: () => 7 }, 0.0016);
      b.ring(trim, 0.02, 0.1, 14).ring(trim, 0.9, 0.98, 14);
      vine(b, trim, trim, 0.16, 0.84, 6, told.seed);
    }
  }
  if (striped) { const b = new Brush(cast, { at: (u, v, off) => body(v, (u - 0.5) * TAU * mix(1, 0.86, v), off), round: () => 2.6 }, 0.0016); for (let i = 0; i < 12; i += 1) b.stroke(trim, Array.from({ length: 8 }, (_, k) => [(i + 0.5) / 12, 0.05 + (k / 7) * 0.88] as const), 0.06); }
  if (velvet) {
    // A cape of mail over the shoulders, and three buckled straps down the front.
    cast.as({ ...p.skin, hex: lit(p.skin.hex, 0.6), rough: 0.5 }, () => { cast.lattice(9, 44, (i, j) => { const a = (j / 44) * TAU, t = i / 8, s = Math.sin(a); return [mix(0.235, 0.09, t ** 0.8) * s, mix(1.235 + 0.04 * s * s, 1.47, t), mix(0.172, 0.085, t ** 0.7) * Math.cos(a)]; }, { wrap: true, shade: (i, j) => ((i + j) % 2 === 0 ? 1 : 0.45) }); });
    cast.as(trim, () => { for (const t of [0.16, 0.36, 0.56]) cast.bar([body(t, -0.22, 0.006), body(t, 0, 0.007), body(t, 0.22, 0.006)], [0.009, 0.009, 0.009], 5, { flat: 0.5 }); });
  }
  // The skirt of the breastplate, and a plate over each thigh.
  cast.as(velvet ? cloth : p.skin, () => { cast.put([0, 0, 0.008], I3, [1, 1, 0.82], () => { cast.turn(lames(velvet ? 1 : 4, 0.86, 1, 0.198, 0.152), 28); }); });
  if (w.has('breeches')) cast.as(cloth, () => { for (const s of SIDES) { cast.put([s * 0.1, 0, 0.005], I3, 1, () => { cast.turn([[0.06, 0.62], [0.118, 0.66], [0.13, 0.75], [0.11, 0.86], [0.08, 0.9]], 20, { bend: (q, a) => [q[0] * (1 + 0.06 * Math.cos(8 * a)), q[1], q[2] * (1 + 0.06 * Math.cos(8 * a))] }); cast.as(trim, () => { for (let i = 0; i < 8; i += 1) { const a = (i / 8) * TAU, at = (r: number, y: number): V3 => [r * Math.sin(a), y, r * Math.cos(a)]; cast.bar([at(0.1, 0.645), at(0.137, 0.7), at(0.138, 0.77), at(0.117, 0.86)], [0.007, 0.008, 0.008, 0.007], 4, { flat: 0.6 }); } }); }); } });
  const longer = w.has('boots') ? 0.54 : 0.63;
  for (const s of SIDES) {
    if (!velvet) plates(cast, longer < 0.6 ? 8 : 5, 7, 0.006, (u, v, off) => { const a = s * 0.62 + (u - 0.5) * 0.98 * mix(0.8, 1, v), r = 0.196 + 0.012 * (1 - v) + off; return [r * Math.sin(a), mix(w.has('breeches') ? 0.72 : longer, 0.88, v), 0.012 + r * 0.86 * Math.cos(a)]; });
    // Shoulder, upper arm, elbow, forearm and glove.
    const top: V3 = [s * 0.205, 1.35, -0.005], elbow: V3 = [s * 0.285, 1.09, -0.03], wrist: V3 = [s * 0.29, 0.875, 0.07], hand: V3 = [s * 0.272, 0.72, 0.11];
    along(cast, elbow, top, [0, 0, 1], (l) => {
      if (striped) { cast.turn([...lames(3, -0.02, l * 0.55, 0.075, 0.1, 0.008), ...lames(2, l * 0.55, l * 0.9, 0.12, 0.112, 0.008), [0.1, l], [0.05, l * 1.13], [0, l * 1.15]], 18); cast.as(trim, () => { for (let i = 0; i < 7; i += 1) { const a = (i / 7) * TAU, at = (r: number, y: number): V3 => [r * Math.sin(a), y, r * Math.cos(a)]; cast.bar([at(0.108, l * 0.52), at(0.127, l * 0.62), at(0.121, l * 0.88), at(0.1, l)], [0.007, 0.008, 0.008, 0.005], 4, { flat: 0.6 }); } }); return; }
      cast.turn([[0.048, 0.02, 1], [0.052, 0.05], [0.055, l * 0.62, 1]], 14);
      cast.put([0, 0, 0], I3, [1, 1, 1.12], () => { cast.turn([...lames(4, l * 0.42, l * 0.86, 0.07, 0.086, 0.005), [0.088, l * 0.86, 1], [0.084, l * 0.98], [0.062, l * 1.1], [0.03, l * 1.16], [0, l * 1.175]], 16); });
    });
    if (!velvet && !striped) { cast.ball([s * 0.142, 1.352, 0.082], [0.082, 0.064, 0.034], 14, 8); cast.ball([s * 0.142, 1.352, -0.084], [0.078, 0.07, 0.03], 12, 7); }
    if (p.gilt && !striped) cast.as(trim, () => { along(cast, elbow, top, [0, 0, 1], (l) => { cast.put([0, 0, 0], I3, [1, 1, 1.12], () => { for (let i = 0; i < 4; i += 1) { const y = mix(l * 0.42, l * 0.86, i / 4), r = mix(0.07, 0.086, i / 4) + 0.0062; cast.turn([[r, y + 0.002], [r - 0.0008, y + 0.013]], 16); } }); }); });
    if (striped) continue;
    cast.ball(elbow, [0.054, 0.056, 0.058], 14, 9);
    cast.ball([elbow[0] + s * 0.046, elbow[1], elbow[2] + 0.012], [0.012, 0.05, 0.058], 12, 8);
    along(cast, wrist, elbow, [0, 0, 1], (l) => { cast.turn([[0.035, 0, 1], [0.04, 0.03], [0.05, l * 0.62], [0.047, l * 0.94, 1]], 14); cast.turn([[0.042, -0.012, 1], [0.05, 0.03], [0.062, 0.085, 1], [0.052, 0.082]], 14); });
    along(cast, hand, wrist, [s, 0, 0], (l) => {
      cast.put([0, 0, 0], I3, [1, 1, 0.56], () => { cast.turn([[0, -0.02], [0.022, -0.012], ...lames(5, 0.004, l * 0.92, 0.034, 0.05, 0.003), [0.042, l]], 12); });
      cast.bar([[-0.036, l * 0.7, 0], [-0.052, l * 0.42, 0.006], [-0.046, l * 0.16, 0.012]], [0.017, 0.015, 0.009], 7);
    });
    cast.as(trim, () => { cast.ball([elbow[0] + s * 0.057, elbow[1], elbow[2] + 0.012], [0.004, 0.013, 0.013], 8, 5); });
    if (half) continue;
    const hip: V3 = [s * 0.096, 0.9, 0], knee: V3 = [s * 0.122, 0.505, 0.03], ankle: V3 = [s * 0.13, 0.1, -0.008], booted = w.has('boots');
    cast.as(DARK, () => { cast.bar([hip, knee, ankle], [0.076, 0.05, 0.036], 10); });
    along(cast, knee, hip, [0, 0, 1], (l) => { cast.turn([...lames(2, 0.05, 0.1, 0.064, 0.066), [0.069, 0.1, 1], [0.079, l * 0.5], [0.086, l * 0.82], [0.084, l * 0.86, 1]], 18); });
    if (booted) cast.as(cloth, () => { cast.stem([[knee[0], 0.5, 0.02], [knee[0], 0.42, 0.012], [knee[0] + s * 0.004, 0.3, -0.004], [ankle[0], 0.12, -0.004]], [0.074, 0.062, 0.06, 0.044], 12, {}, 3); cast.stem([[ankle[0], 0.05, -0.05], [ankle[0], 0.06, 0.03], [ankle[0] + s * 0.02, 0.038, 0.14], [ankle[0] + s * 0.03, 0.03, 0.21]], [0.045, 0.054, 0.045, 0.028], 11, { front: [0, 1, 0], flat: 0.85 }, 3); });
    else {
      along(cast, ankle, knee, [0, 0, 1], (l) => { cast.turn([[0.044, -0.03, 1], [0.04, 0.03], [0.053, l * 0.42], [0.06, l * 0.62], [0.052, l * 0.88, 1]], 16); });
      // The foot: plates over the instep down to a blunt toe, or a shoe of cloth.
      cast.as(velvet ? cloth : w.has('breeches') ? DARK : p.skin, () => { along(cast, [ankle[0] + s * 0.028, 0.03, 0.215], [ankle[0], 0.052, -0.05], [0, 1, 0], (l) => { cast.put([0, 0, 0], I3, [1, 1, 0.66], () => { cast.turn([[0, -0.012], [0.03, 0], ...lames(5, 0.012, l * 0.72, 0.046, 0.05, 0.003), [0.05, l * 0.8], [0.034, l], [0, l * 1.05]], 14); }); }); });
    }
    cast.ball([knee[0], knee[1], knee[2] + 0.008], [0.062, 0.064, 0.066], 14, 9);
    cast.ball([knee[0] + s * 0.052, knee[1], knee[2] + 0.004], [0.012, 0.05, 0.058], 12, 8);
  }
  if (!w.has('headless')) helm(cast, p.skin, trim, w.has('open') ? cloth : null, velvet);
  if (half) cast.as(STAND, () => { const foot = upper ? 0.72 : 0.46; cast.bar([[0, foot, 0], [0, 1.02, 0]], [0.03, 0.03], 10); cast.turn([[0.15, foot, 1], [0.15, foot + 0.014, 1], [0, foot + 0.02]], 22); });
  else cast.as(STAND, () => { cast.put([0, 0, 0.05], I3, 1, () => { cast.turn([[0.32, -0.03], [0.32, -0.004, 1], [0.316, 0, 1], [0, 0]], 32); }); });
};

/** A closed helmet with its collar of plates, a comb and a visor that comes to a beak; an `open` one shows its lining, an `old` one is round and full of holes to breathe by. */
function helm(cast: Cast, steel: Paint, trim: Paint, open: Paint | null, old: boolean): void {
  if (!old) cast.put([0, 0, 0], I3, [1, 1, 0.94], () => { cast.turn([...lames(3, 1.408, 1.482, 0.132, 0.088, 0.006), [0.083, 1.49]], 24); });
  if (open) {
    // A bowl over the brow, cheek pieces at the sides, and red stuff where the face would be.
    cast.as(open, () => { cast.ball([0, 1.56, 0.004], [0.088, 0.105, 0.1], 14, 9); });
    cast.lattice(8, 30, (i, j) => { const a = (j / 30) * TAU; return loft(SKULL, mix(0.42, 1, i / 7), a, 0.006); }, { wrap: true });
    cast.lattice(7, 25, (i, j) => { const a = 0.72 + (j / 24) * (TAU - 1.44); return loft(SKULL, mix(0.02, 0.46, i / 6), a, 0.008 + 0.03 * (1 - i / 6) ** 3); });
    cast.grid(3, 13, (i, j) => { const a = ((j / 12) * 2 - 1) * 1.05, q = loft(SKULL, 0.45, a, 0.008 + 0.05 * (1 - i / 2) * Math.cos(a)); return [q[0], q[1] - 0.012 + 0.012 * i, q[2]]; });
    cast.as(trim, () => { for (const s of SIDES) cast.stem(Array.from({ length: 7 }, (_, i) => loft(SKULL, mix(0.03, 0.44, i / 6), s * 0.72, 0.014)), Array.from({ length: 7 }, () => 0.006), 5, {}, 2); cast.stem(Array.from({ length: 13 }, (_, i) => { const a = ((i / 12) * 2 - 1) * 1.05, q = loft(SKULL, 0.45, a, 0.008 + 0.052 * Math.cos(a)); return [q[0], q[1] - 0.01, q[2]] as const; }), Array.from({ length: 13 }, () => 0.006), 5, {}, 1); cast.turn([[0.022, 1.722], [0.01, 1.74], [0.018, 1.756], [0, 1.78]], 9); });
    return;
  }
  cast.lattice(13, 30, (i, j) => loft(SKULL, i / 12, (j / 30) * TAU), { wrap: true });
  if (!old) cast.as(trim, () => { cast.stem([[0, 1.64, 0.112], [0, 1.74, 0.062], [0, 1.768, -0.012], [0, 1.73, -0.088], [0, 1.64, -0.13]], [0.004, 0.014, 0.018, 0.014, 0.004], 6, { front: [1, 0, 0], flat: 0.3 }, 4); });
  const beak = old ? 0.03 : 0.062, REACH = 1.38, face = (u: number, v: number, off = 0): V3 => { const a = (u * 2 - 1) * REACH, t = Math.abs(u * 2 - 1) ** 2.2, y = mix(mix(1.502, 1.634, v), 1.6, t), q = loft(SKULL, (y - 1.47) / 0.258, a, 0.008 + off); return [q[0], y, q[2] + beak * Math.exp(-((a / 0.42) ** 2)) * Math.sin(Math.PI * Math.min(1, 0.12 + v * 0.86)) ** 0.8]; };
  cast.lattice(8, 21, (i, j) => face(j / 20, i / 7));
  cast.as(DARK, () => { cast.grid(2, 17, (i, j) => { const a = ((j / 16) * 2 - 1) * 1.12, y = 1.632 + 0.011 * i, q = loft(SKULL, (y - 1.47) / 0.258, a, 0.004); return [q[0], y, q[2]]; }); });
  const holes = new Brush(cast, { at: (u, v, off) => face(u, v, off), round: () => 2.1 }, 0.0014);
  if (old) for (let i = 0; i < 26; i += 1) holes.blot(DARK, 0.5 + (i % 2 === 0 ? 1 : -1) * (0.05 + 0.04 * (Math.floor(i / 2) % 5)), 0.2 + 0.2 * Math.floor(i / 10), () => 0.032, 6);
  else for (const s of SIDES) for (let i = 0; i < 4; i += 1) holes.stroke(DARK, [[0.5 + s * (0.1 + 0.045 * i), 0.28], [0.5 + s * (0.1 + 0.045 * i), 0.62 - 0.04 * i]], 0.045);
  cast.as(trim, () => { for (const s of SIDES) cast.ball([s * 0.104, 1.602, 0.012], [0.006, 0.015, 0.015], 9, 5); });
}

/** A stage hero's costume after the antique: an embroidered coat with a skirt of straps, and a crested helmet over a black head. */
const costume: Maker = (cast, w, told) => {
  const p = paintsOf(w, told, 'cloth'), gilt = p.gilt ?? paintOf('gilt'), red = p.cloth ?? painted('#8f2420', '#4a1512', 0.9), thread = painted('#8a6a34', '#4f3a1c', 0.6);
  cast.use(p.skin);
  const wall = { at: (u: number, v: number, off: number): V3 => loft(TORSO, v, (u - 0.5) * TAU, 0.006 + off), round: (): number => 2.4 };
  cast.lattice(13, 34, (i, j) => loft(TORSO, i / 12, (j / 34) * TAU, 0.006), { wrap: true });
  const b = new Brush(cast, wall, 0.0018);
  // Two beasts face each other over a scroll.
  for (const s of SIDES) { b.curve(thread, [[0.5 + s * 0.03, 0.62], [0.5 + s * 0.07, 0.74], [0.5 + s * 0.12, 0.66], [0.5 + s * 0.17, 0.72], [0.5 + s * 0.15, 0.82]], [0.03, 0.075, 0.02], 5).curve(thread, [[0.5 + s * 0.08, 0.7], [0.5 + s * 0.12, 0.86], [0.5 + s * 0.17, 0.88]], [0.05, 0.05, 0.01], 4); vine(b, thread, thread, 0.28, 0.5, 9, told.seed + (s > 0 ? 1 : 0)); }
  b.ring(gilt, 0.05, 0.1, 40).ring(gilt, 0.16, 0.19, 40);
  for (const s of SIDES) cast.as(red, () => { cast.bar([loft(TORSO, 0.72, s * 0.62, 0.012), loft(TORSO, 0.95, s * 0.8, 0.02), loft(TORSO, 0.72, s * 2.5, 0.012)], [0.03, 0.034, 0.03], 7, { flat: 0.35 }); });
  // The straps hang from the waist and from the shoulders.
  const strap = (paint: Paint, at: (u: number, v: number, off: number) => V3, mark: boolean): void => { cast.as(paint, () => { cast.grid(4, 3, (i, j) => at(j / 2, i / 3, 0)); cast.grid(4, 3, (i, j) => at(j / 2, i / 3, -0.006), { flip: true }); }); if (mark) { const l = new Brush(cast, { at, round: () => 0.32 }, 0.0016); l.stroke(thread, [[0.5, 0.08], [0.5, 0.92]], 0.03); for (const v of [0.22, 0.44, 0.66]) l.curve(thread, [[0.14, v + 0.07], [0.5, v], [0.86, v + 0.07]], 0.05, 3); } };
  for (let i = 0; i < 18; i += 1) strap(i % 2 === 0 ? p.skin : red, (u, v, off) => { const a = ((i + (u - 0.5) * 0.94) / 18) * TAU, r = mix(0.205, 0.158, v) + off + (i % 2 === 0 ? 0.006 : 0); return [r * Math.sin(a), mix(0.7, 1, v), r * 0.82 * Math.cos(a)]; }, i % 2 === 0);
  for (const s of SIDES) for (let i = 0; i < 7; i += 1) strap(i % 2 === 0 ? p.skin : red, (u, v, off) => { const a = ((i + 0.5 + (u - 0.5) * 0.92) / 7) * Math.PI, r = mix(0.092, 0.06, v) + off; return [s * (0.17 + 0.05 * (1 - v) + r * 0.55 * Math.sin(a)), mix(1.18, 1.385, v), s * r * 1.05 * -Math.cos(a)]; }, false);
  cast.as(DARK, () => { cast.stem([[0, 1.4, 0], [0, 1.47, 0.004], [0, 1.52, 0.012]], [0.062, 0.055, 0.06], 12, {}, 2); cast.ball([0, 1.565, 0.012], [0.074, 0.105, 0.09], 14, 9); });
  cast.as(p.hair ?? painted('#3c4a58', '#1f262e', 0.5), () => { cast.lattice(8, 28, (i, j) => { const a = (j / 28) * TAU; return loft(SKULL, mix(0.34, 1, i / 7), a, 0.014); }, { wrap: true }); });
  cast.as(gilt, () => {
    cast.grid(3, 15, (i, j) => { const a = ((j / 14) * 2 - 1) * 1.15, q = loft(SKULL, 0.36, a, 0.016 + 0.045 * (1 - i / 2) * Math.cos(a)); return [q[0], q[1] - 0.006 + 0.02 * i, q[2]]; });
    cast.lattice(3, 27, (i, j) => { const a = 1 + (j / 26) * (TAU - 2); return loft(SKULL, mix(0.16, 0.4, i / 2), a, 0.018 + 0.02 * (1 - i / 2)); });
    for (let i = 0; i < 11; i += 1) { const t = i / 10, a = mix(-0.5, 2.1, t); cast.stem([[0, 1.7 + 0.045 * Math.cos(a), -0.012 - 0.09 * Math.sin(a)], [0, 1.7 + 0.11 * Math.cos(a), -0.012 - 0.15 * Math.sin(a)], [0, 1.7 + 0.155 * Math.cos(a - 0.12), -0.012 - 0.2 * Math.sin(a - 0.12)]], [0.012, 0.018, 0.013], 6, { front: [1, 0, 0], flat: 0.7 }, 3); }
    for (const s of SIDES) cast.stem([[s * 0.03, 1.665, 0.112], [s * 0.075, 1.69, 0.075], [s * 0.1, 1.655, 0.03], [s * 0.085, 1.64, 0.07]], [0.007, 0.01, 0.009, 0.003], 6, {}, 4);
  });
  cast.as(STAND, () => { cast.bar([[0, 0.55, 0], [0, 1, 0]], [0.06, 0.06], 14); });
};

export const HARNESS: Readonly<Record<string, Maker>> = { harness, costume };
