/**
 * What figures wear (./body.ts): cloths that hang from the body and fold as their school carves them, and what lies on them: rolls, girdles, scarves, jewels.
 * Metres on a figure 1.75 m tall. Worker-safe.
 */
import type { Field } from '../../collection/sculpture/field.js';
import { add, cross, lerp, mad, mix, noise, norm, rot, smooth, sub } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import { overChest, upTrunk } from './body.js';
import type { Flesh } from './body.js';
import type { Cast, Paint } from './cast.js';
import { laid } from './folds.js';
import type { Folds } from './folds.js';
import type { Limb } from './pose.js';
import { path, shell, spine } from './shell.js';
import type { Ring } from './shell.js';

type Surface = (t: number, a: number) => V3;

/** A crest every whole step of `x`, sharper with `k`. */
const crest = (x: number, k: number): number => (0.5 + 0.5 * Math.cos(2 * Math.PI * x)) ** k;

export interface Robe {
  /** How closely it is worked, 1 for a statue as large as life. */
  readonly q: number;
  /** Height of the hem over the ground; a seated robe ends on the seat. */
  readonly hem: number;
  /** Height of the folds, metres. */
  readonly deep: number;
  readonly folds: Folds;
  readonly grow?: number;
  readonly cling?: number;
  readonly taut?: number;
  /** One shoulder bare, the neck cut low in a V, or a bodice that ends under the arms. */
  readonly bare?: 'right' | 'none' | 'low' | 'bodice';
  readonly paint?: Paint;
  /** Edge rolls along the neck. */
  readonly roll?: number;
  /** Over the arms too, which it hangs from. */
  readonly arms?: boolean;
  /** A cloak open in front, so many degrees to each side. */
  readonly open?: number;
  readonly flare?: number;
  /** Only its front, so many degrees to each side: the rest lies under a cloak. */
  readonly only?: number;
  readonly seed: number;
}

/** Where a cloth's line starts: on the ground between the feet, and nearer to plumb under the hips the higher its hem lies, or its rings would tilt. */
const ground = (body: Flesh, y: number): V3 => { const { legs: [a, b], pelvis: h } = body.bones, k = 1 - smooth(0.5, 0.15, h[1] - y); return [mix(h[0], mix(a.end[0], b.end[0], 0.5) * 0.7, k), y, mix(h[2], mix(a.end[2], b.end[2], 0.5) * 0.7, k)]; };

/** A robe from the neck to its hem. */
export function robe(cast: Cast, body: Flesh, o: Robe): Surface {
  const { bones: b } = body, seated = b.pelvis[1] < 0.6, one = o.bare === 'right', field: Field = one ? body.left : o.arms === false ? body.trunk : body.robed, foot = ground(body, o.hem);
  const bust = o.hem > b.waist[1], line = bust ? overChest(body, [b.chest[0], o.hem, b.chest[2]]) : upTrunk(body, seated ? [[b.pelvis[0], o.hem, b.pelvis[2] + 0.02], b.pelvis] : [foot, lerp(foot, b.pelvis, 0.33), lerp(foot, b.pelvis, 0.66), b.pelvis], seated ? 0.36 : 0.2);
  const low = bust ? 0.42 : seated ? 0.62 : 0.8, neck = (o.bare === 'low' ? 0.13 : 0.045) * (bust ? 2.4 : 1), legs = seated || bust ? -1 : ((b.pelvis[1] - 0.1 - o.hem) / (b.neck[1] - o.hem)) * 0.9, cut = laid(o.folds, o.deep, legs, bust ? o.q * 0.6 : seated ? o.q * 0.75 : o.q * (0.5 + 0.5 * Math.min(1, (b.neck[1] - o.hem) / 1.3)), o.seed);
  // Under the right arm the edge of a robe worn on one shoulder.
  const top = (w: number): number => { const a = w > Math.PI ? w - 2 * Math.PI : w; return one ? mix(1, low - 0.02 + 0.03 * Math.cos(a), smooth(0.75, -0.35, Math.sin(a + 0.25))) : o.bare === 'bodice' ? 0.83 + 0.025 * Math.cos(a) : 1 - neck * Math.max(0, Math.cos(a)) ** 3; };
  const fold = cut.fold, flare = o.flare ?? 0;
  // One who kneels: rays close enough to find the knees far in front of the hips.
  const kneels = b.pelvis[1] > 0.2 && b.pelvis[1] < 0.4;
  const place = shell(cast, field, line, {
    rows: cut.rows, cols: Math.round(cut.cols * (kneels ? 1.3 : 1) * (o.open !== undefined ? 1 - o.open / 220 : o.only !== undefined ? o.only / 150 : 1)), out: kneels ? 0.52 : 0.46, ...(kneels ? { rays: [16, 48] as const } : {}), ...(o.open !== undefined ? { from: o.open, to: 360 - o.open, lip: 0.022 } : o.only !== undefined ? { from: -o.only, to: o.only } : {}), span: (a) => [0, top(a)], ...(bust ? { hem: 0.03 } : {}), cloth: { grow: o.grow ?? 0.011, cling: o.cling ?? 0.3, taut: o.taut ?? 0.6 },
    ...(cut.warp ? { warp: cut.warp } : {}), ...(cut.shade ? { shade: cut.shade } : {}), ...(fold || flare > 0 || kneels ? { fold: (t: number, a: number, _: number, p: V3) => (fold?.(t, a) ?? 0) + flare * Math.max(0, b.pelvis[1] - p[1]) + (kneels ? 0.034 * smooth(0.45, 0.2, t) : 0) } : {}), ...(o.paint ? { paint: o.paint } : {}),
  });
  if (o.roll !== undefined && o.open === undefined) {
    const n = 22, r = o.roll, pts = Array.from({ length: n + 1 }, (_, i) => place(1, -Math.PI + (2 * Math.PI * i) / n)), roll = (): void => { cast.bar(pts, pts.map(() => r), 5, { open: true }); };
    if (o.paint) cast.as(o.paint, roll);
    else roll();
  }
  return place;
}

export interface Skirt {
  readonly q: number;
  readonly hem: number;
  /** Height of the waistband. */
  readonly top: number;
  readonly deep: number;
  readonly folds: Folds;
  readonly cling?: number;
  readonly taut?: number;
  readonly grow?: number;
  readonly paint?: Paint;
  /** Widens to the hem by so much a metre. */
  readonly flare?: number;
  readonly from?: number;
  readonly to?: number;
  readonly seed: number;
}

/** A skirt, a dhoti or a kilt from the waist down. */
export function skirt(cast: Cast, body: Flesh, o: Skirt): Surface {
  // A dancer's skirt stands out from the waist as a bell, level all round.
  const { bones: b } = body, bell = (o.flare ?? 0) > 0.4, foot: V3 = bell ? [b.pelvis[0], o.hem, b.pelvis[2]] : ground(body, o.hem), high = lerp(b.pelvis, b.waist, (o.top - b.pelvis[1]) / 0.13), cut = laid(o.folds, o.deep, 0.95, o.q * (0.45 + 0.4 * Math.min(1, (o.top - o.hem) / 0.9)), o.seed), fold = cut.fold;
  return shell(cast, body.trunk, spine([foot, lerp(foot, b.pelvis, 0.33), lerp(foot, b.pelvis, 0.7), high]), {
    rows: cut.rows, cols: cut.cols, out: 0.42, from: o.from ?? -180, to: o.to ?? 180, lip: 0.014, cloth: { grow: o.grow ?? 0.009, cling: o.cling ?? 0.5, taut: o.taut ?? 0.4 }, ...(cut.warp ? { warp: cut.warp } : {}), ...(cut.shade ? { shade: cut.shade } : {}),
    fold: (t, a, _, p) => (fold?.(t, a) ?? 0) + (o.flare ?? 0) * Math.max(0, o.top - p[1]) ** (bell ? 0.8 : 1.2), ...(o.paint ? { paint: o.paint } : {}),
  });
}

/** Cloth wound round each leg of one who sits or dances: a dhoti's legs, breeches. */
export function wound(cast: Cast, body: Flesh, o: { readonly q: number; readonly to: number; readonly grow: number; readonly deep: number; readonly paint?: Paint; readonly seed: number }): void {
  body.bones.legs.forEach((l, i) => {
    const up = norm(sub(l.joint, l.root)), down = norm(sub(l.end, l.joint)), rows = Math.round(13 * o.q), cols = Math.round(14 * o.q), k = (o.seed % 31) / 5 + i, front = norm(sub(l.joint, lerp(l.root, l.end, 0.5)));
    const piece = (pts: readonly V3[], first: boolean): Surface => {
      return shell(cast, body.lap, spine(pts, front), { rows, cols, out: 0.13, capped: [first ? null : 0.004, first ? 0.006 : null], fold: (t, a) => o.grow * (first ? smooth(0, 0.3, t) : 1) + o.deep * (crest(t * 4 + 0.09 * a * a + 0.3 * noise(a + k, t * 3), 1.2) - 0.4), shade: (t, a) => 0.7 + 0.3 * crest(t * 4 + 0.09 * a * a + 0.3 * noise(a + k, t * 3), 0.8), ...(o.paint ? { paint: o.paint } : {}) });
    };
    const thigh = piece([l.root, lerp(l.root, l.joint, 0.5), mad(l.joint, up, 0.02)], true);
    // The knee under the cloth, as round as the thigh ends.
    const knee = (): void => { let r = 0; for (let a = 0; a < 8; a += 1) { const p = sub(thigh(0.94, (a / 4) * Math.PI), l.joint); r += Math.hypot(p[0], p[1], p[2]) / 8; } cast.ball(l.joint, [r, r, r], 12, 8); };
    if (o.paint) cast.as(o.paint, knee); else knee();
    if (o.to > 0.55) piece([mad(l.joint, down, -0.02), lerp(l.joint, l.end, o.to - 0.5), lerp(l.joint, l.end, 2 * o.to - 1)], false);
  });
}

/** The cloth over crossed legs: rays fanned from the lap's middle, over the shins and down to the seat. */
export function lap(cast: Cast, body: Flesh, o: { readonly q: number; readonly deep: number; readonly folds: Folds; readonly grow?: number; readonly paint?: Paint; readonly taut?: number; readonly seed: number }): Surface {
  const { bones: b } = body, [l, r] = b.legs, rows = Math.round((o.folds === 'none' ? 12 : 21) * o.q), cols = Math.round(40 * o.q), n = o.folds === 'string' ? 6 : 4.5, mid: V3 = [0, 0.055, mix(l.joint[2], r.end[2], 0.5) * 0.72], k = (o.seed % 61) / 6;
  const ring = (t: number): Ring => ({ o: mid, m: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], e: mix(-0.22, 1.5, t) });
  return shell(cast, body.lap, ring, {
    rows, cols, out: 0.62, rays: [14, 26], cloth: { grow: o.grow ?? 0.012, cling: 9, taut: o.taut ?? 0.35 },
    fold: (t, a, w) => (o.folds === 'none' ? 0 : o.deep * smooth(0.95, 0.7, t) * (crest(t * n + 0.6 * Math.cos(a) + 0.3 * noise(a * 2 + k, t * 3), 1.2) - 0.4) * Math.min(1, w / 0.25)),
    shade: (t, a) => (o.folds === 'none' ? 1 : 0.68 + 0.32 * crest(t * n + 0.6 * Math.cos(a) + 0.3 * noise(a * 2 + k, t * 3), 0.8)), ...(o.paint ? { paint: o.paint } : {}),
  });
}

/** A robe over the knees of one who sits on a throne, down to the hem at the feet. */
export function kneeling(cast: Cast, body: Flesh, o: { readonly q: number; readonly deep: number; readonly folds: Folds; readonly hem: number; readonly grow?: number; readonly paint?: Paint; readonly taut?: number; readonly seed: number }): Surface {
  const { bones: b } = body, [l, r] = b.legs, knee = lerp(l.joint, r.joint, 0.5), end = lerp(l.end, r.end, 0.5), back = add(b.pelvis, [0, 0, 0.02]), k = (o.seed % 61) / 6;
  // A kilt ends at the knees.
  const kilt = o.hem > end[1] + 0.22, line = path([...(kilt ? [[[knee[0], knee[1] - 0.012, knee[2] - 0.035], [0, 0.95, 0.3]] as const] : [[[end[0], o.hem, end[2] - 0.05], [0, 0, 1]], [[knee[0], mix(o.hem, knee[1], 0.55), knee[2] - 0.045], [0, 0.05, 1]], [[knee[0], knee[1] - 0.05, knee[2] - 0.06], [0, 0.7, 0.7]]] as const), [lerp(knee, back, 0.5), [0, 1, 0.15]], [back, [0, 1, 0.1]]]);
  const f = (t: number, a: number): number => mix(crest((10 * a) / (2 * Math.PI) + 0.35 * noise(a * 1.7 + k, t * 3), 1.4), crest(t * 11 + 0.5 * a * a + 0.25 * noise(a * 2, t * 5 + k), 1.2), smooth(0.45, 0.66, kilt ? 1 : t));
  // The cloth stretched between the thighs.
  if (kilt) { const web = (): void => { cast.stem([add(back, [0, -0.02, 0]), lerp(back, knee, 0.45), mad(knee, sub(back, knee), 0.08)], [0.1, 0.1, 0.085], 10); }; if (o.paint) cast.as(o.paint, web); else web(); }
  return shell(cast, body.lap, line, {
    rows: Math.round((kilt ? 16 : 32) * o.q), cols: Math.round(34 * o.q), out: 0.4, from: -128, to: 128, lip: 0.02, cloth: { grow: o.grow ?? 0.014, cling: (t) => (t < 0.55 && !kilt ? 0.12 : 9), taut: o.taut ?? (kilt ? 0.85 : 0.55) },
    fold: (t, a) => (o.folds === 'none' ? 0 : o.deep * (f(t, a) - 0.4)), shade: (t, a) => (o.folds === 'none' ? 1 : 0.65 + 0.35 * Math.min(1, 1.4 * f(t, a))), ...(o.paint ? { paint: o.paint } : {}),
  });
}

/** A sleeve along an arm, from the shoulder to a share `to` of it, hanging `loose` metres under the forearm. */
export function sleeve(cast: Cast, body: Flesh, l: Limb, o: { readonly q: number; readonly grow: number; readonly loose?: number; readonly to?: number; readonly deep?: number; readonly paint?: Paint; readonly seed: number }): void {
  if (l.left < 0.5) return;
  const to = o.to ?? 1, end = to <= 0.5 ? lerp(l.root, l.joint, to * 2) : lerp(l.joint, l.end, to * 2 - 1), up = norm(sub(l.joint, l.root)), pts: V3[] = [mad(l.root, up, -0.05), lerp(l.root, l.joint, 0.5), ...(to > 0.55 ? [l.joint, lerp(l.joint, end, 0.5)] : []), end], k = (o.seed % 61) / 6;
  const line = spine(pts, l.face);
  shell(cast, body.whole, line, { rows: Math.round(17 * o.q * (0.4 + 0.6 * to)), cols: Math.round(12 * o.q), out: 0.1, capped: [0.002, (o.loose ?? 0) > 0.05 ? 0 : null], shade: (t) => 0.72 + 0.28 * crest(t * 6, 0.8), fold: (t, _, r, p) => {
    const { o: c } = line(t), down = Math.max(0, (c[1] - p[1]) / Math.max(0.01, r)), fold = crest(t * 6 + 0.25 * noise(p[0] * 9 + k, p[1] * 9), 1.2) - 0.4;
    return o.grow * smooth(0, 0.12, t) - 0.004 * smooth(0.06, 0, t) + (o.deep ?? 0.006) * fold * smooth(0.02, 0.2, t) + (o.loose ?? 0) * down ** 1.5 * smooth(0.45, 1, t);
  }, ...(o.paint ? { paint: o.paint } : {}) });
}

/** A cloth hanging from the line `pts`, `long` metres down at each of them, with upright folds; both its sides are seen. */
export function fall(cast: Cast, pts: readonly V3[], long: readonly number[], out: V3, { rows = 7, cols = 13, deep = 0.012, waves = 3 }: { readonly rows?: number; readonly cols?: number; readonly deep?: number; readonly waves?: number } = {}): void {
  const line = spine(pts), z = norm(out), at = (i: number, j: number, k: number): V3 => {
    const t = j / (cols - 1), v = i / (rows - 1), { o } = line(t), x = t * (long.length - 1), n = Math.min(long.length - 2, Math.floor(x)), l = mix(long[n] ?? 0.3, long[n + 1] ?? long[n] ?? 0.3, x - n);
    const w = deep * (0.35 + 0.65 * v) * Math.sin(2 * Math.PI * waves * t) + k * 0.008, zig = 0.035 * Math.abs(((t * waves * 2) % 2) - 1) * v * l * 2;
    return [o[0] + z[0] * w, o[1] - v * l + zig, o[2] + z[2] * w];
  };
  for (const k of [1, -1]) cast.lattice(rows, cols, (i, j) => at(i, j, k), { down: true, flip: k < 0 });
}

/** A flat band along points, `wide` metres: a scarf, a sash, a stole. */
export const band = (cast: Cast, pts: readonly V3[], wide: number, front: V3 = [0, 0, 1], thick = 0.22): void => {
  const line = spine(pts), n = Math.max(6, pts.length * 3), at = Array.from({ length: n + 1 }, (_, i) => line(i / n).o);
  cast.bar(at, at.map((_, i) => wide * 0.5 * (i === 0 || i === n ? 0.5 : 1)), 6, { front, flat: thick });
};

/** A ring round the body on a surface, between two angles: a girdle, a necklace; it droops `drop` metres in front. */
export function ringOn(cast: Cast, place: Surface, t: number, r: number, { from = -180, to = 180, drop = 0, sides = 5, beads = 0, up = 0.004 }: { readonly from?: number; readonly to?: number; readonly drop?: number; readonly sides?: number; readonly beads?: number; readonly up?: number } = {}): void {
  const n = Math.round((to - from) / 14), a = (i: number): number => ((from + ((to - from) * i) / n) * Math.PI) / 180;
  const pts = Array.from({ length: n + 1 }, (_, i) => { const w = a(i), p = place(t - drop * Math.max(0, Math.cos(w)) ** 2, w), out = norm([Math.sin(w), 0.2, Math.cos(w)]); return mad(p, out, up); });
  if (beads > 0) { for (let i = 0; i < beads; i += 1) { const x = (i / Math.max(1, beads - 1)) * n, k = Math.min(n - 1, Math.floor(x)), p = lerp(pts[k] ?? [0, 0, 0], pts[k + 1] ?? [0, 0, 0], x - k); cast.ball(p, [r, r, r], 5, 3); } }
  else cast.bar(pts, pts.map(() => r), sides, { open: true });
}

/** A ring round a limb at a share of it. */
export function armlet(cast: Cast, l: Limb, share: number, r: number, thick: number, high = 1): void {
  if (l.left < 1 && share > l.left) return;
  const upper = share < 0.5, a = upper ? l.root : l.joint, b = upper ? l.joint : l.end, p = lerp(a, b, upper ? share * 2 : share * 2 - 1), y = norm(sub(b, a)), z = norm(sub(l.face, mad([0, 0, 0], y, l.face[0] * y[0] + l.face[1] * y[1] + l.face[2] * y[2])));
  cast.put(p, [cross(y, z), y, z], 1, () => { cast.turn([[r - 0.004, -thick * high], [r + thick, -thick * 0.35 * high], [r + thick, thick * 0.35 * high], [r - 0.004, thick * high]], 9); });
}

/** A place on the body's own axes at the breast. */
export const breast = (body: Flesh, x: number, y: number, z: number): V3 => add(body.bones.chest, rot(body.ribs, [x, y, z]));
