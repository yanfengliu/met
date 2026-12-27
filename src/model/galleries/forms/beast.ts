/**
 * Animals in the round: a solid body of a few masses for each kind, its skin read along the spine, the neck, the head and the legs (./shell.ts), then ears, horns,
 * mane and tail. Also the heads that gods wear on a man's shoulders. Metres for an animal about 1 m at the shoulder, facing +Z. Worker-safe.
 */
import { Field } from '../../collection/sculpture/field.js';
import { add, basisFrom, clamp, cross, dot, I3, lerp, mad, mix, noise, norm, rot, rotX, rotY, smooth, sub } from '../../collection/sculpture/vec.js';
import type { M3, V3 } from '../../collection/sculpture/vec.js';
import { Brush } from './brush.js';
import type { Cast, Paint, V2 } from './cast.js';
import { lit } from './palette.js';
import { shell, spine } from './shell.js';
import type { Ring } from './shell.js';

export type Kind = 'horse' | 'lion' | 'lioness' | 'cat' | 'dog' | 'bull' | 'buffalo' | 'boar' | 'deer' | 'goat' | 'ram' | 'elephant' | 'hippo' | 'monkey' | 'baboon' | 'jackal' | 'camel' | 'mule' | 'fantastic' | 'leopard';
export type Poise = 'stand' | 'walk' | 'trot' | 'rear' | 'sit' | 'lie' | 'graze' | 'drink';

/** Measures at the shoulder's height 1: legs, the body's length and depths, the neck, the head. */
interface Make {
  readonly leg: number;
  readonly long: number;
  readonly chest: number;
  readonly belly: number;
  readonly rump: number;
  readonly wide: number;
  /** How long the neck is, and its rise in degrees. */
  readonly neck: number;
  readonly rise: number;
  readonly thick: number;
  /** The head's length, how deep it is at the brow and at the muzzle, and how it hangs, degrees under the level. */
  readonly head: number;
  readonly brow: number;
  readonly muzzle: number;
  readonly hang: number;
  readonly limb: number;
  readonly paw: 'hoof' | 'paw' | 'cloven' | 'pad';
  readonly tail: readonly [long: number, r: number, tuft: number];
}
const MAKES: Readonly<Record<Kind, Make>> = {
  horse: { leg: 0.56, long: 0.96, chest: 0.23, belly: 0.215, rump: 0.235, wide: 0.72, neck: 0.5, rise: 52, thick: 0.125, head: 0.42, brow: 0.115, muzzle: 0.07, hang: 48, limb: 0.052, paw: 'hoof', tail: [0.62, 0.05, 1] },
  mule: { leg: 0.56, long: 0.94, chest: 0.22, belly: 0.21, rump: 0.22, wide: 0.7, neck: 0.44, rise: 44, thick: 0.105, head: 0.43, brow: 0.115, muzzle: 0.075, hang: 46, limb: 0.046, paw: 'hoof', tail: [0.5, 0.02, 2] },
  lion: { leg: 0.5, long: 1.06, chest: 0.25, belly: 0.17, rump: 0.2, wide: 0.72, neck: 0.24, rise: 42, thick: 0.2, head: 0.29, brow: 0.155, muzzle: 0.095, hang: 12, limb: 0.066, paw: 'paw', tail: [0.75, 0.024, 2] },
  lioness: { leg: 0.5, long: 1.1, chest: 0.22, belly: 0.165, rump: 0.195, wide: 0.72, neck: 0.25, rise: 32, thick: 0.135, head: 0.27, brow: 0.125, muzzle: 0.08, hang: 12, limb: 0.06, paw: 'paw', tail: [0.8, 0.026, 0] },
  leopard: { leg: 0.48, long: 1.14, chest: 0.2, belly: 0.165, rump: 0.195, wide: 0.74, neck: 0.22, rise: 34, thick: 0.15, head: 0.225, brow: 0.145, muzzle: 0.082, hang: 14, limb: 0.06, paw: 'paw', tail: [0.85, 0.028, 0] },
  cat: { leg: 0.55, long: 1.05, chest: 0.19, belly: 0.17, rump: 0.2, wide: 0.72, neck: 0.25, rise: 58, thick: 0.115, head: 0.23, brow: 0.125, muzzle: 0.06, hang: 8, limb: 0.048, paw: 'paw', tail: [0.85, 0.03, 0] },
  dog: { leg: 0.56, long: 0.95, chest: 0.215, belly: 0.15, rump: 0.17, wide: 0.68, neck: 0.3, rise: 52, thick: 0.115, head: 0.35, brow: 0.105, muzzle: 0.058, hang: 12, limb: 0.046, paw: 'paw', tail: [0.4, 0.028, 0] },
  jackal: { leg: 0.56, long: 1.1, chest: 0.16, belly: 0.12, rump: 0.14, wide: 0.66, neck: 0.32, rise: 62, thick: 0.085, head: 0.36, brow: 0.085, muzzle: 0.04, hang: 6, limb: 0.036, paw: 'paw', tail: [0.75, 0.04, 0] },
  bull: { leg: 0.42, long: 1.2, chest: 0.31, belly: 0.285, rump: 0.27, wide: 0.74, neck: 0.28, rise: 14, thick: 0.22, head: 0.4, brow: 0.14, muzzle: 0.095, hang: 42, limb: 0.066, paw: 'cloven', tail: [0.72, 0.02, 2] },
  buffalo: { leg: 0.36, long: 1.14, chest: 0.36, belly: 0.27, rump: 0.22, wide: 0.66, neck: 0.24, rise: -14, thick: 0.25, head: 0.4, brow: 0.17, muzzle: 0.095, hang: 58, limb: 0.06, paw: 'cloven', tail: [0.4, 0.018, 2] },
  boar: { leg: 0.36, long: 1.3, chest: 0.33, belly: 0.28, rump: 0.27, wide: 0.62, neck: 0.18, rise: 0, thick: 0.26, head: 0.5, brow: 0.17, muzzle: 0.07, hang: 24, limb: 0.055, paw: 'cloven', tail: [0.3, 0.015, 0] },
  deer: { leg: 0.62, long: 0.92, chest: 0.19, belly: 0.17, rump: 0.18, wide: 0.66, neck: 0.42, rise: 58, thick: 0.085, head: 0.3, brow: 0.08, muzzle: 0.042, hang: 22, limb: 0.034, paw: 'cloven', tail: [0.12, 0.03, 0] },
  goat: { leg: 0.5, long: 1.02, chest: 0.23, belly: 0.22, rump: 0.21, wide: 0.7, neck: 0.32, rise: 48, thick: 0.115, head: 0.33, brow: 0.095, muzzle: 0.06, hang: 26, limb: 0.045, paw: 'cloven', tail: [0.12, 0.03, 0] },
  ram: { leg: 0.46, long: 1.06, chest: 0.27, belly: 0.26, rump: 0.25, wide: 0.78, neck: 0.27, rise: 44, thick: 0.15, head: 0.33, brow: 0.11, muzzle: 0.068, hang: 26, limb: 0.045, paw: 'cloven', tail: [0.3, 0.05, 0] },
  elephant: { leg: 0.42, long: 1.0, chest: 0.32, belly: 0.33, rump: 0.3, wide: 0.8, neck: 0.12, rise: 22, thick: 0.22, head: 0.32, brow: 0.2, muzzle: 0.12, hang: 44, limb: 0.105, paw: 'pad', tail: [0.45, 0.018, 1] },
  hippo: { leg: 0.32, long: 1.45, chest: 0.36, belly: 0.37, rump: 0.36, wide: 0.82, neck: 0.12, rise: 4, thick: 0.28, head: 0.54, brow: 0.2, muzzle: 0.215, hang: 12, limb: 0.115, paw: 'pad', tail: [0.18, 0.03, 0] },
  monkey: { leg: 0.55, long: 0.75, chest: 0.2, belly: 0.17, rump: 0.17, wide: 0.8, neck: 0.12, rise: 66, thick: 0.115, head: 0.22, brow: 0.12, muzzle: 0.08, hang: 6, limb: 0.045, paw: 'paw', tail: [0.7, 0.024, 0] },
  baboon: { leg: 0.55, long: 0.78, chest: 0.25, belly: 0.2, rump: 0.21, wide: 0.86, neck: 0.12, rise: 62, thick: 0.17, head: 0.32, brow: 0.12, muzzle: 0.075, hang: 14, limb: 0.055, paw: 'paw', tail: [0.6, 0.022, 0] },
  camel: { leg: 0.6, long: 0.9, chest: 0.23, belly: 0.21, rump: 0.19, wide: 0.7, neck: 0.62, rise: 50, thick: 0.085, head: 0.34, brow: 0.085, muzzle: 0.055, hang: 8, limb: 0.045, paw: 'pad', tail: [0.4, 0.018, 1] },
  fantastic: { leg: 0.46, long: 1.0, chest: 0.27, belly: 0.2, rump: 0.21, wide: 0.76, neck: 0.32, rise: 58, thick: 0.18, head: 0.33, brow: 0.165, muzzle: 0.12, hang: 8, limb: 0.066, paw: 'paw', tail: [0.6, 0.05, 2] },
};
const DEG = Math.PI / 180;

const CATS: ReadonlySet<Kind> = new Set<Kind>(['lion', 'lioness', 'leopard', 'cat', 'fantastic', 'monkey', 'baboon']);
/** The skull and its jaws, from the poll `ahead` to the nose: an upper lip over a shorter chin, and a cat's two pads. */
function skullOf(g: Field, m: Make, kind: Kind, poll: V3, ahead: V3, b: M3): void {
  const nose = mad(poll, ahead, m.head), U = m.muzzle, B = m.brow, at = (y: number, x: number, z: number): V3 => add(mad(nose, ahead, y * U), rot(b, [x * U, 0, z * U]));
  g.ellipsoid(mad(poll, ahead, m.head * 0.2), [B * 0.82, m.head * 0.34, B], b, { k: 0.03 });
  g.cone(mad(poll, ahead, m.head * 0.24), at(-0.9, 0, 0.1), [B * 0.66, B * 0.84], [U * 0.74, U * 0.7], b, { k: 0.03 });
  g.ellipsoid(at(-0.72, 0, 0.16), [U * 0.86, U * 0.74, U * 0.7], b, { k: 0.02 });
  g.ellipsoid(at(-1.2, 0, -0.5), [U * 0.62, U * 0.95, U * 0.36], b, { k: 0.02 });
  if (CATS.has(kind)) for (const e of [-1, 1]) g.ellipsoid(at(-0.5, e * 0.4, -0.02), [U * 0.46, U * 0.52, U * 0.44], b, { k: 0.012 });
  for (const e of [-1, 1]) { g.ellipsoid(add(mad(poll, ahead, m.head * 0.36), rot(b, [e * B * 0.5, 0, B * 0.56])), [B * 0.26, m.head * 0.1, B * 0.24], b, { k: 0.02 }); g.ellipsoid(add(mad(poll, ahead, m.head * 0.22), rot(b, [e * B * 0.42, 0, -B * 0.35])), [B * 0.36, m.head * 0.2, B * 0.5], b, { k: 0.025 }); }
}
/** The rings of a head: along it, then fanned round the nose so that it closes in a dome. */
const headRings = (m: Make, poll: V3, ahead: V3): ((t: number) => Ring) => { const nose = mad(poll, ahead, m.head), line = spine([mad(poll, ahead, -m.head * 0.1), mad(poll, ahead, m.head * 0.5), mad(nose, ahead, -m.muzzle * 0.95)], [0, 1, 0]), dome = 0.3; return (t) => (t > 1 - dome ? { ...line(1), e: 1.45 * ((t - 1 + dome) / dome) } : line(t / (1 - dome))); };

export interface BeastSpec {
  readonly kind: Kind;
  readonly poise?: Poise;
  /** The head turned to its left, degrees. */
  readonly look?: number;
  readonly saddle?: boolean;
  readonly mouth?: boolean;
  readonly headless?: boolean;
  readonly wings?: boolean;
  /** A man's head on a lion's body, in a royal headcloth: the caller sets it there. */
  readonly bare?: boolean;
  /** Lotus and reeds drawn over the hide in dark lines. */
  readonly marsh?: boolean;
  readonly seed: number;
}
/** What a rider or a man's head needs to know: the back's height, and the neck's end with the head's axes. */
export interface Stood { readonly back: V3; readonly crown: V3; readonly head: M3 }

/** An animal on the ground at the origin, its middle over it. */
export function beast(cast: Cast, s: BeastSpec, q: number, paints: { readonly mane?: Paint; readonly horn?: Paint; readonly dark?: Paint; readonly cloth?: Paint } = {}): Stood {
  const m = MAKES[s.kind], poise = s.poise ?? 'stand', f = new Field(), n = (v: number): number => Math.max(5, Math.round(v * q));
  const H = m.leg + m.chest * 1.7, half = m.long / 2;
  // The body's line from the rump to the breast, in its own upright plane.
  let rump: V3 = [0, H - m.rump * 0.92, -half], loin: V3 = [0, H - m.belly * 0.98, -half * 0.25], breast: V3 = [0, H - m.chest * 0.98, half * 0.78];
  const lift = poise === 'rear' ? 52 : poise === 'sit' ? 50 : 0;
  if (poise === 'lie') { const down = H - m.belly * 1.98; rump = [0, rump[1] - down - 0.02, rump[2]]; loin = [0, loin[1] - down, loin[2]]; breast = [0, breast[1] - down + 0.07, breast[2] * 0.96]; }
  if (lift > 0) {
    const was = rump, up = rotX(-lift);
    rump = poise === 'sit' ? [0, m.rump * 0.8, -half * 0.62] : [0, m.leg * 0.92, -half * 0.62];
    loin = add(rump, rot(up, sub(loin, was)));
    breast = add(rump, rot(up, sub(breast, was)));
  }
  const line = norm(sub(breast, rump)), trunk = basisFrom(line, [0, 1, 0]);
  f.ellipsoid(mad(rump, line, 0.05), [m.rump * m.wide, m.rump * 1.12, m.rump], trunk, { k: 0.05 });
  f.cone(rump, loin, [m.rump * m.wide * 0.8, m.rump * 0.86], [m.belly * m.wide, m.belly], trunk, { k: 0.07 });
  f.cone(loin, breast, [m.belly * m.wide, m.belly], [m.chest * m.wide * 0.96, m.chest], trunk, { k: 0.07 });
  f.ellipsoid(breast, [m.chest * m.wide, m.chest * 1.0, m.chest * 1.02], trunk, { k: 0.05 });
  if (s.kind === 'buffalo' || s.kind === 'camel') f.ellipsoid(s.kind === 'camel' ? add(loin, [0, m.belly * 0.95, 0.02]) : add(breast, [0, m.chest * 0.62, -0.12]), [0.13, 0.2, 0.17], I3, { k: 0.09 });
  // Neck and head.
  // Degas's two lowered heads. The mane stays on the crest as the neck lowers through the horizontal.
  const lowered = poise === 'graze' || poise === 'drink';
  const rise = (poise === 'graze' ? -29 : poise === 'drink' ? -9 : poise === 'sit' ? 74 : poise === 'rear' ? m.rise + 26 : poise === 'lie' ? Math.max(m.rise, 48) : m.rise) * DEG, turn = rotY(s.look ?? 0);
  const root = mad(add(breast, [0, m.chest * 0.42, 0]), line, m.chest * 0.2), poll = add(root, rot(turn, [0, m.neck * Math.sin(rise), m.neck * Math.cos(rise)]));
  const hang = (lowered ? 69 : poise === 'sit' || poise === 'lie' ? m.hang * 0.7 : poise === 'rear' ? m.hang * 0.8 : m.hang) * DEG, ahead = rot(turn, [0, -Math.sin(hang), Math.cos(hang)]), skull = basisFrom(ahead, [0, 1, 0]);
  const throat = rot(turn, lowered ? [0, -1, 0] : [0, 0.2, 1]), neck = basisFrom(sub(poll, root), throat);
  f.cone(mad(root, norm(sub(poll, root)), -0.08), poll, [m.thick * 0.95, m.chest * 0.74], [m.thick * 0.72, m.thick * 0.95], neck, { k: 0.07 });
  const head = new Field();
  for (const g of [f, head]) {
    if (g === f && s.headless === true) continue;
    skullOf(g, m, s.kind, poll, ahead, skull);
  }
  // Legs: fore pair from the shoulder, hind pair from the hip.
  const legs: V3[][] = [], low = Math.min(1, m.leg / 0.42), stub = m.leg < 0.34, bow = stub ? 0.15 : 1, limbs = stub ? new Field() : f;
  for (const e of [-1, 1]) {
    const x = e * m.chest * m.wide * 0.62, xr = e * m.rump * m.wide * 0.62, on = (poise === 'walk' ? e * 0.13 : poise === 'trot' ? e * 0.2 : 0) * low, L = m.leg, heel = Math.min(0.12, L * 0.32);
    const fore: V3[] = poise === 'lie' ? [[x * 1.15, breast[1] - 0.02, breast[2] - 0.02], [x * 1.42, 0.09, breast[2] - 0.06], [x * 1.34, 0.05, breast[2] + L * 0.42], [x * 1.2, 0.045, breast[2] + L * 0.72]]
      : poise === 'rear' ? [add(breast, [x, -0.04, 0.04]), add(breast, [x * 1.15, -0.1 + e * 0.05, 0.3]), add(breast, [x * 1.1, -0.34 + e * 0.06, 0.32]), add(breast, [x * 1.05, -0.43 + e * 0.07, 0.24])]
        : poise === 'sit' ? [add(breast, [x, -0.05, 0.03]), [x * 1.05, breast[1] * 0.62, breast[2] + 0.0], [x, breast[1] * 0.3, breast[2] + 0.05], [x, 0.045, breast[2] + 0.07]]
          : [add(breast, [x, -0.02, 0.0]), [x, L * 0.98, breast[2] - 0.03 + on * 0.5], [x * 0.95, L * (0.52 + (on > 0.15 ? 0.14 : 0)), breast[2] + 0.02 * bow + on * 1.3], [x * 0.95, heel + (on > 0.15 ? 0.2 : 0), breast[2] - 0.005 + on * (on > 0.15 ? 1.1 : 1.6)], [x * 0.95, 0.04 + (on > 0.15 ? 0.15 : 0), breast[2] + 0.025 * bow + on * (on > 0.15 ? 0.9 : 1.7)]];
    const hind: V3[] = poise === 'lie' ? [[xr * 1.3, rump[1] - 0.02, rump[2] + 0.06], [xr * 1.95, 0.17, rump[2] + 0.36], [xr * 1.9, 0.07, rump[2] + 0.08], [xr * 1.85, 0.045, rump[2] + 0.4]]
      : poise === 'sit' ? [[xr, rump[1], rump[2] + 0.05], [xr * 1.75, m.rump * 1.35, rump[2] + 0.34], [xr * 1.55, 0.09, rump[2] + 0.12], [xr * 1.5, 0.045, rump[2] + 0.42]]
        : poise === 'rear' ? [add(rump, [xr, -0.02, 0.03]), [xr * 1.15, rump[1] * 0.62, rump[2] + 0.26], [xr * 1.05, rump[1] * 0.36, rump[2] + 0.04], [xr, 0.1, rump[2] + 0.12], [xr, 0.04, rump[2] + 0.15]]
          : [[xr, rump[1] - 0.02, rump[2] + 0.05], [xr * 1.12, L * 0.98, rump[2] + (stub ? 0.05 : 0.13) - on * 0.6], [xr, L * (0.55 + (on < -0.15 ? 0.08 : 0)), rump[2] + (stub ? 0.03 : -0.06) - on * 1.2], [xr, heel + 0.01 + (on < -0.15 ? 0.1 : 0), rump[2] + (stub ? 0.03 : -0.005) - on * 1.5], [xr, 0.04 + (on < -0.15 ? 0.06 : 0), rump[2] + 0.03 - on * 1.5]];
    legs.push(fore, hind);
  }
  const r = m.limb, thickness = (i: number, last: number, hind: boolean): number => (i === 0 ? (hind ? 2.6 : 2.1) : i === 1 ? (hind ? 1.9 : 1.45) : i < last ? 0.92 : 0.95) * r;
  legs.forEach((l, k) => { l.slice(1).forEach((p, i) => { const a = l[i] ?? p, last = l.length - 1, b = basisFrom(sub(p, a), [0, 0, 1]), r0 = thickness(i, last, k % 2 === 1), r1 = thickness(i + 1, last, k % 2 === 1); for (const g of new Set([f, limbs])) g.cone(a, p, [r0 * 0.72, r0 * 1.12], [r1 * 0.82, r1], b, { k: i === 0 ? 0.06 : 0.02 }); }); });
  // The trunk closes in a dome at the rump and at the breast; the neck grows out of it.
  const body = spine([rump, loin, breast], [0, 1, 0]), dome = 0.24, down = poise === 'lie' ? { ground: 0 } : {};
  const hide = shell(cast, f, (t) => (t < dome ? { ...body(0), e: -1.45 * (1 - t / dome) } : t > 1 - dome ? { ...body(1), e: 1.45 * ((t - 1 + dome) / dome) } : body((t - dome) / (1 - 2 * dome))), { rows: n(25), cols: n(24), rays: [19, 24], out: Math.max(m.chest, m.rump, m.belly) * (poise === 'lie' ? 1.7 : 1.32), capped: [0.003, 0.003], ...down });
  const up = norm(sub(poll, root));
  shell(cast, f, spine([mad(root, up, -m.chest * 0.5), mad(root, up, 0.02), lerp(root, poll, 0.6), mad(poll, up, s.headless === true ? 0 : m.brow * 0.1)], throat), { rows: n(12), cols: n(19), rays: [11, 20], out: Math.max(m.chest * 0.92, m.thick * 1.25), capped: [null, s.headless === true ? 0.01 : null], fold: (t) => -0.007 * smooth(0.42, 0.12, t) });
  // (A leg so short that the belly hangs about it is read by itself, or its rays would run on into the belly.)
  legs.forEach((l, k) => { const last = l.length - 1, end = l[last] ?? [0, 0, 0]; shell(cast, limbs, spine([lerp(l[0] ?? end, l[1] ?? end, 0.35), ...l.slice(1)], k % 2 === 1 ? [0, 0, 1] : [0, 0, 1]), { rows: n(13), cols: n(9), out: 0.2, capped: [null, 0.01], ...down, fold: poise === 'lie' ? (t) => 0.004 - 0.07 * smooth(0.8, 0.45, t) : (t) => -0.016 * smooth(0.42, 0.14, t) }); paw(cast, end, m, sub(end, l[last - 1] ?? end), poise === 'rear' && k % 2 === 0, q); });
  if (s.headless !== true && s.bare !== true) {
    const face = shell(cast, head, headRings(m, poll, ahead), { rows: n(19), cols: n(18), out: m.brow * 1.9, capped: [m.head * 0.03, 0.002] });
    dressed(cast, s, m, poll, skull, paints, q, root);
    if (s.marsh === true) { const ink = paints.dark ?? { ...cast.paint, hex: lit(cast.paint.hex, 0.3) }; marsh(cast, (t, a) => hide(dome + (1 - 2 * dome) * t, a), [0, loin[1], 0], ink, 1.8, [[0.16, 0.32, 0.5, -0.34], [0.5, 0.42, 0.5, 0.06], [0.84, 0.3, 0.5, 0.3]]); marsh(cast, (t, a) => face(0.02 + 0.6 * t, a), poll, ink, 1.1, [[0.36, 0.36, 0.42, 0.9]]); }
  }
  // Mane down the neck, tail, saddle.
  const back: V3 = lerp(loin, breast, 0.25);
  if ((s.kind === 'horse' || s.kind === 'mule') && s.headless !== true) { const crestward = neck[2], hair = (): void => { for (let i = 0; i < 9; i += 1) { const t = i / 8, o = mad(lerp(root, poll, 0.08 + 0.95 * t), crestward, -m.thick * mix(1.55, 0.86, t)); cast.stem([o, add(o, rot(turn, [0.05, 0.02, 0.015])), add(o, rot(turn, [0.075, -0.075, 0.03]))], [0.03, 0.028, 0.006], 6, { flat: 0.6 }); } }; if (paints.mane) cast.as(paints.mane, hair); else hair(); }
  const [long, tr, tuft] = m.tail, from = mad(rump, line, -m.rump * 0.55), start = add(from, [0, m.rump * 0.42, 0]), bend = poise === 'lie' || poise === 'sit' ? [start, add(start, [0.06, -0.1, -0.1]), [0.2, 0.05, start[2] - 0.02], [0.34, 0.045, start[2] + 0.2]] as V3[] : [start, add(start, [0, 0.03, -0.09]), add(start, [0.02, -long * 0.5, -0.12]), add(start, [0.03, -long, -0.08])];
  const tail = (): void => { cast.stem(bend, tuft === 1 ? [tr * 0.6, tr, tr * 1.25, tr * 0.3] : [tr * 1.2, tr, tr * 0.8, tr * 0.6], 8); const e = bend[3]; if (tuft === 2 && e) cast.ball(e, [0.035, 0.05, 0.035], 8, 5); };
  if (paints.mane && tuft > 0) cast.as(paints.mane, tail); else tail();
  if (s.saddle === true) {
    const cloth = (): void => { cast.lattice(5, 17, (i, j) => { const a = (j / 16 - 0.5) * 3.7, z = back[2] - 0.24 + (i / 4) * 0.44, w = m.belly * m.wide + 0.022, h = m.belly + 0.024; return [w * Math.sin(a), mix(loin[1], breast[1], (z - loin[2]) / (breast[2] - loin[2])) + h * Math.cos(a), z]; }, { flip: true }); };
    if (paints.cloth) cast.as(paints.cloth, cloth); else cloth();
    cast.stem([[0, back[1] + m.belly * 1.12, back[2] - 0.2], [0, back[1] + m.belly * 1.03, back[2] - 0.03], [0, back[1] + m.belly * 1.18, back[2] + 0.12]], [0.09, 0.075, 0.05], 10, { flat: 0.35 });
  }
  return { back: [0, back[1] + m.belly * 0.98, back[2] - 0.04], crown: poll, head: [skull[0], skull[1], skull[2]] };
}

/** Open lotus on their stems, drawn in the dark lines of a tomb hippopotamus on both sides of a skin: how far along it, how high, how tall and how far each leans. `wide`: how much longer the skin is than high. */
function marsh(cast: Cast, skin: (t: number, a: number) => V3, mid: V3, ink: Paint, wide: number, flowers: readonly (readonly [x: number, y: number, tall: number, lean: number])[]): void {
  for (const e of [-1, 1]) {
    const left = skin(0.5, e * 1.5)[0] > 0, b = new Brush(cast, { at: (u, v, lift) => { const p = skin(clamp(left ? 1 - u : u, 0, 1), e * (1 - v) * 2), out = norm([p[0] - mid[0], p[1] - mid[1], 0]); return mad(p, out, lift); }, round: () => wide }, 0.006);
    for (const [x, y, tall, lean] of flowers) {
      const o = left ? 1 - x : x, l = left ? -lean : lean, tip = (k: number, far: number, bend = 1): V2 => { const a = l + k * 0.25 * bend; return [o + (Math.sin(a) * tall * far * (1 - 0.02 * k * k)) / wide, y + Math.cos(a) * tall * far * (1 - 0.02 * k * k)]; };
      b.curve(ink, [[o - (0.12 * l) / wide, 0.02], [o - (0.05 * l) / wide, y * 0.5], [o, y]], 0.018);
      for (let k = -3; k <= 3; k += 1) b.curve(ink, [[o, y], tip(k, 0.55, 1.35), tip(k, 1)], Math.abs(k) === 3 ? 0.02 : 0.013);
      for (let k = -3; k < 3; k += 1) b.curve(ink, [tip(k, 1), tip(k + 0.5, 0.8), tip(k + 1, 1)], 0.013, 3);
    }
  }
}

/** A hoof, or a paw with its toes. */
function paw(cast: Cast, o: V3, m: Make, way: V3, up: boolean, q: number): void {
  const r = m.limb;
  cast.put(o, up ? basisFrom(norm([-way[0], -way[1], -way[2]]), [0, 0, 1]) : I3, 1, () => {
    if (m.paw === 'hoof' || m.paw === 'pad') { cast.turn([[r * 1.22, -0.04], [r * 1.2, -0.032, 1], [r * 0.95, 0.03, 1], [r * 0.7, 0.036], [0, 0.036]], Math.max(8, Math.round(12 * q))); return; }
    if (m.paw === 'cloven') { for (const e of [-1, 1]) cast.stem([[e * r * 0.4, 0.03, -0.01], [e * r * 0.45, -0.008, 0.02], [e * r * 0.42, -0.026, 0.055]], [r * 0.6, r * 0.62, r * 0.3], 7, {}, 2); return; }
    for (const e of [-1.5, -0.5, 0.5, 1.5]) cast.stem([[e * r * 0.44, 0.012, -0.01], [e * r * 0.56, 0.0, r * 0.9], [e * r * 0.56, -0.028, r * 1.5]], [r * 0.5, r * 0.46, r * 0.26], 6, {}, 2);
  });
}

/** Ears, eyes, nostrils, horns and manes, on a head whose length runs along `b`'s middle axis from the poll. */
function dressed(cast: Cast, s: BeastSpec, m: Make, poll: V3, b: M3, paints: { readonly mane?: Paint; readonly horn?: Paint; readonly dark?: Paint }, q: number, root?: V3): void {
  // In the head's own axes: x to its left, y toward the nose, z up.
  const L = m.head, B = m.brow, U = m.muzzle, { kind } = s, on = (x: number, y: number, z: number): V3 => [x, y, z], horn = (make: () => void): void => { if (paints.horn) cast.as(paints.horn, make); else make(); };
  cast.put(poll, b, 1, () => {
    for (const e of [-1, 1]) {
      // Eyes under their lids, nostrils.
      const eye = (): void => { cast.ball(on(e * B * 0.62, L * 0.4, B * 0.42), [B * 0.12, B * 0.17, B * 0.13], 8, 5); };
      if (paints.dark) cast.as(paints.dark, eye); else eye();
      cast.stem([on(e * B * 0.6, L * 0.31, B * 0.52), on(e * B * 0.7, L * 0.4, B * 0.59), on(e * B * 0.62, L * 0.49, B * 0.48)], [0.004, B * 0.07, 0.004], 5, {}, 2);
      const cat = CATS.has(kind), line = { ...cast.paint, hex: lit(cast.paint.hex, 0.42) };
      cast.as(paints.dark ?? line, () => {
        // Nostrils to the sides, a cat's nose between its pads, and the mouth's line under the lip.
        if (cat) { if (e > 0) cast.stem([on(-U * 0.24, L - U * 0.16, U * 0.44), on(0, L + U * 0.0, U * 0.36), on(U * 0.24, L - U * 0.16, U * 0.44)], [U * 0.07, U * 0.17, U * 0.07], 6, {}, 2); }
        else cast.ball(on(e * U * 0.5, L - U * 0.22, U * 0.3), [U * 0.1, U * 0.15, U * 0.13], 7, 4);
        cast.stem([on(e * U * 0.86, L - U * 2.0, -U * 0.3), on(e * U * 0.8, L - U * 1.1, -U * 0.24), on(e * U * 0.42, L - U * 0.22, -U * (cat ? 0.42 : 0.26)), on(0, L - U * 0.06, -U * (cat ? 0.24 : 0.26))], [U * 0.02, U * 0.06, U * 0.07, U * 0.05], 5, {}, 2);
      });
      const pointed = kind === 'horse' || kind === 'jackal' || kind === 'cat' || kind === 'dog' || kind === 'mule', long = kind === 'jackal' ? 2.1 : kind === 'mule' ? 2.3 : kind === 'horse' ? 1.25 : kind === 'cat' ? 1.05 : 0.95;
      if (pointed) cast.stem([on(e * B * 0.5, L * 0.04, B * 0.72), on(e * B * 0.62, -L * 0.02, B * (0.9 + long * 0.35)), on(e * B * 0.6, L * 0.0, B * (0.9 + long * 0.85))], [B * 0.2, B * 0.27, B * 0.03], 7, { front: [0, 1, 0], flat: 0.35 });
      else if (kind === 'elephant') cast.lattice(6, 11, (i, j) => { const a = -1.0 + (3.1 * j) / 10, r = (i / 5) * B * (1.75 - 0.35 * Math.abs(a - 0.2)), c = Math.cos(a) * r, d = Math.sin(a) * r, wave = 0.02 * Math.sin(j * 1.9) * (i / 5); return [e * (B * 0.74 + 0.62 * c + wave), L * 0.2 - 0.72 * c + 0.12 * d, B * 0.25 - d - 0.1 * c]; }, { flip: e > 0 });
      else if (kind === 'lion' || kind === 'lioness' || kind === 'leopard' || kind === 'monkey' || kind === 'baboon' || kind === 'hippo' || kind === 'fantastic') cast.ball(on(e * B * (kind === 'leopard' ? 0.6 : 0.72), L * 0.02, B * (kind === 'leopard' ? 0.58 : 0.72)), [B * 0.24, B * 0.1, B * 0.26], 8, 5);
      else cast.stem([on(e * B * 0.6, L * 0.02, B * 0.5), on(e * B * 1.15, -L * 0.04, B * 0.5), on(e * B * 1.6, L * 0.02, B * 0.36)], [B * 0.14, B * 0.24, B * 0.03], 7, { front: [0, 1, 0], flat: 0.4 });
      // Horns and tusks.
      if (kind === 'bull') horn(() => { cast.stem([on(e * B * 0.45, L * 0.0, B * 0.72), on(e * B * 1.3, -L * 0.02, B * 0.95), on(e * B * 1.62, L * 0.12, B * 1.75)], [B * 0.18, B * 0.14, B * 0.02], 8); });
      else if (kind === 'buffalo') horn(() => { cast.stem([on(e * B * 0.6, L * 0.02, B * 0.45), on(e * B * 1.15, L * 0.02, B * 0.6), on(e * B * 1.12, L * 0.03, B * 1.2)], [B * 0.16, B * 0.13, B * 0.02], 8); });
      else if (kind === 'goat' || kind === 'deer') horn(() => { cast.stem([on(e * B * 0.28, L * 0.05, B * 0.8), on(e * B * 0.6, -L * 0.2, B * 2.0), on(e * B * (kind === 'deer' ? 1.7 : 1.0), -L * 0.5, B * 2.9)], [B * 0.19, B * 0.14, B * 0.03], 7); if (kind === 'deer') for (const [t, up] of [[0.35, 0.7], [0.7, 0.6]] as const) cast.stem([on(e * B * mix(0.35, 1.3, t), -L * 0.4 * t, B * (0.9 + 1.7 * t)), on(e * B * (mix(0.35, 1.3, t) + 0.25), L * (0.25 - 0.4 * t), B * (1.2 + 1.7 * t + up))], [B * 0.1, B * 0.02], 5); });
      else if (kind === 'ram') horn(() => { cast.stem(Array.from({ length: 8 }, (_, i): V3 => { const a = -0.6 + i * 0.72, r = B * (0.95 - i * 0.075); return on(e * B * (0.62 + i * 0.09), L * 0.16 - r * Math.cos(a), B * 0.28 + r * Math.sin(a + 1.2) * 0.9); }), Array.from({ length: 8 }, (_, i) => B * (0.3 - i * 0.034)), 8, {}, 2); });
      else if (kind === 'boar') horn(() => { cast.stem([on(e * U * 0.8, L * 0.8, -U * 0.4), on(e * U * 1.3, L * 0.83, U * 0.1), on(e * U * 1.15, L * 0.8, U * 0.8)], [U * 0.17, U * 0.13, U * 0.02], 6); });
      else if (kind === 'elephant') horn(() => { cast.stem([on(e * U * 0.6, L * 0.78, -U * 0.2), on(e * U * 0.85, L * 1.15, -U * 0.15), on(e * U * 0.8, L * 1.35, U * 0.35)], [U * 0.22, U * 0.17, U * 0.03], 7); });
    }
    if (kind === 'elephant') cast.stem([on(0, L * 0.72, U * 0.35), on(0, L * 1.1, -U * 0.2), on(0.02, L * 1.15, -U * 2.1), on(-0.04, L * 0.95, -U * 3.7), on(-0.09, L * 1.2, -U * 3.9)], [U * 0.85, U * 0.7, U * 0.5, U * 0.34, U * 0.24], 10);
    // The mouth's line.
    if (s.mouth === true || kind === 'fantastic') { const dark = (): void => { cast.stem([on(-U * 0.8, L * 0.72, -U * 0.42), on(0, L * 1.03, -U * 0.5), on(U * 0.8, L * 0.72, -U * 0.42)], [U * 0.13, U * 0.24, U * 0.13], 6, { flat: 0.8 }); }; if (paints.dark) cast.as(paints.dark, dark); else dark(); }
    if (kind === 'lion' || kind === 'fantastic' || kind === 'baboon') {
      // A mane about the face, back over the poll and down the neck to its root: rows of locks, each hanging over the next.
      const wide = [0.86, 1.16, 1.36, 1.48, 1.5, 1.34], rows = Math.round(21 * q) + 1, cols = Math.round(42 * q), v = root ? sub(root, poll) : mad([0, 0, 0], b[1], -L), down: V3 = [dot(v, b[0]), dot(v, b[1]), dot(v, b[2])], aim = norm(down), long = L * 0.22 + Math.max(L * 1.14, Math.hypot(...down) * 1.02);
      const way: { readonly at: V3; readonly up: V3 }[] = []; let mid: V3 = [0, L * 0.22, 0]; for (let i = 0; i <= rows; i += 1) { const d = norm(lerp([0, -1, 0], aim, smooth(0, L * 0.6, (i / rows) * long - L * 0.22))); way.push({ at: mid, up: mad([0, 0, 0], d, -1) }); mid = mad(mid, d, long / rows); }
      const mane = (): void => {
        cast.lattice(rows + 1, cols, (i, j) => {
          const t = Math.max(0, Math.min(1, i / rows)), a = (j / cols) * 2 * Math.PI, x = Math.sin(a), z = Math.cos(a), k = t * 5, w = Math.min(4, Math.floor(k)), out = B * mix(wide[w] ?? 1, wide[w + 1] ?? 1, k - w) * (z < 0 ? 1.1 : 1);
          const row = t * 4.4, lock = Math.abs(Math.sin(a * 6.5 + Math.floor(row) * 1.57 + 0.5 * Math.sin(3 * a))), lift = (row % 1) * lock ** 0.6, r = out * (0.9 + 0.2 * lift) + 0.01 * noise(a * 4, t * 9, s.seed);
          const n = Math.min(rows - 1, Math.floor(t * rows)), f = t * rows - n, one = way[n], two = way[n + 1]; if (!one || !two) return [0, 0, 0];
          const c = lerp(one.at, two.at, f), up = norm(lerp(one.up, two.up, f)), high = cross([1, 0, 0], up); return mad(mad(mad(c, [1, 0, 0], x * r), high, z * r), up, -0.03 * lift);
        }, { wrap: true, flip: true, shade: (i, j) => { const t = i / rows, a = (j / cols) * 2 * Math.PI, row = t * 4.4; return 0.55 + 0.45 * Math.abs(Math.sin(a * 6.5 + Math.floor(row) * 1.57 + 0.5 * Math.sin(3 * a))) * (0.4 + 0.6 * (row % 1)); } });
      };
      if (paints.mane) cast.as(paints.mane, mane); else mane();
    }
  });
}

/** An animal's head on a god's shoulders, its muzzle to the front: `h` high from the throat to the crown, at the origin. */
export function muzzle(cast: Cast, kind: Kind, h: number, q: number, paints: { readonly mane?: Paint; readonly horn?: Paint; readonly dark?: Paint } = {}): void {
  const m = MAKES[kind], k = h / (m.brow * 2.2), poll: V3 = [0, m.brow * 0.2, -m.head * 0.25], tip = kind === 'elephant' ? 34 : kind === 'jackal' ? 4 : 14, ahead: V3 = [0, -Math.sin(tip * DEG), Math.cos(tip * DEG)], b = basisFrom(ahead, [0, 1, 0]), f = new Field();
  cast.put([0, 0, 0], I3, k, () => {
    skullOf(f, m, kind, poll, ahead, b);
    shell(cast, f, headRings(m, poll, ahead), { rows: Math.round(21 * q), cols: Math.round(20 * q), out: m.brow * 1.9, capped: [m.head * 0.03, 0.002] });
    // The neck under it.
    cast.stem([[0, -m.brow * 2.1, -m.head * 0.16], [0, -m.brow * 0.9, -m.head * 0.12], mad(poll, ahead, m.head * 0.1)], [m.brow * 0.72, m.brow * 0.7, m.brow * 0.6], 12, {}, 2);
    dressed(cast, { kind, seed: 1 }, m, poll, b, paints, q);
  });
}
/** Falcon and ibis heads, `h` high. */
export function birdHead(cast: Cast, kind: 'falcon' | 'ibis' | 'cock', h: number): void {
  cast.put([0, 0, 0], I3, h, () => {
    cast.ball([0, 0.05, 0], [0.3, 0.36, 0.38], 14, 9);
    cast.stem([[0, -0.75, -0.08], [0, -0.35, -0.06], [0, 0, 0]], [0.3, 0.26, 0.26], 12, {}, 2);
    cast.stem(kind === 'ibis' ? [[0, 0.06, 0.3], [0, 0.0, 0.75], [0, -0.4, 1.15], [0, -0.85, 1.3]] : [[0, 0.06, 0.26], [0, 0.04, 0.48], [0, -0.16, 0.56]], kind === 'ibis' ? [0.13, 0.09, 0.06, 0.02] : [0.15, 0.1, 0.02], 8);
    for (const e of [-1, 1]) cast.ball([e * 0.25, 0.1, 0.17], [0.05, 0.07, 0.07], 8, 5);
  });
}
