/**
 * Pots, bottles, bowls, cups and ewers of every material: one outline to each type, its handles, spout, feet and lid, and the ways a potter, a painter or a smith
 * covers its walls. Built 1 high. Worker-safe.
 */
import { I3, mix, rotX, rotY } from '../../collection/sculpture/vec.js';
import type { V3 } from '../../collection/sculpture/vec.js';
import type { Cast, Paint, V2 } from './cast.js';
import { Brush, flat } from './brush.js';
import type { Wall } from './brush.js';
import { COVERS } from './covers.js';
import { curve, handle, pot } from './joint.js';
import type { PotOptions } from './joint.js';
import { painted } from './palette.js';
import type { Maker, Told, Words } from './work.js';
import { paintsOf } from './work.js';

/** Where the wall that takes the decoration begins, on what stands on a stem. */
const STEMS: Readonly<Record<string, number>> = { kylix: 0.5, goblet: 0.48, chalice: 0.54, krater: 0.2, calyx: 0.18, urn: 0.2, column: 0.12, amphora: 0.07, hydria: 0.08, oinochoe: 0.07, gui: 0.18, tureen: 0.12, teapot: 0.05 };
/** `[radius, height]` from the foot to the lip, 1 high. */
const OUTLINES: Readonly<Record<string, readonly V2[]>> = {
  vase: [[0.17, 0], [0.18, 0.03], [0.14, 0.08], [0.21, 0.3], [0.28, 0.55], [0.26, 0.72], [0.14, 0.84], [0.13, 0.92], [0.19, 1]],
  meiping: [[0.17, 0], [0.165, 0.04], [0.19, 0.25], [0.27, 0.55], [0.3, 0.74], [0.23, 0.88], [0.1, 0.93], [0.095, 0.965], [0.13, 1]],
  bottle: [[0.17, 0], [0.16, 0.04], [0.25, 0.16], [0.29, 0.3], [0.23, 0.46], [0.1, 0.6], [0.075, 0.76], [0.08, 0.93], [0.11, 1]],
  gourd: [[0.16, 0], [0.16, 0.03], [0.28, 0.2], [0.3, 0.34], [0.2, 0.52], [0.12, 0.6], [0.19, 0.74], [0.17, 0.86], [0.07, 0.95], [0.08, 1]],
  jar: [[0.24, 0], [0.23, 0.04], [0.33, 0.25], [0.43, 0.52], [0.42, 0.74], [0.28, 0.9], [0.24, 0.94], [0.27, 1]],
  ginger: [[0.22, 0], [0.21, 0.03], [0.25, 0.25], [0.35, 0.55], [0.36, 0.72], [0.25, 0.87], [0.17, 0.9], [0.17, 1]],
  jug: [[0.2, 0], [0.2, 0.03], [0.3, 0.25], [0.34, 0.45], [0.27, 0.66], [0.18, 0.78], [0.17, 0.88], [0.22, 1]],
  bowl: [[0.3, 0], [0.28, 0.12], [0.34, 0.16], [0.68, 0.42], [0.9, 0.75], [1, 1]],
  deep: [[0.24, 0], [0.23, 0.1], [0.3, 0.14], [0.52, 0.36], [0.62, 0.68], [0.68, 1]],
  dish: [[1.5, 0], [1.5, 0.12], [2.2, 0.3], [3.0, 0.6], [3.7, 0.86], [4, 1]],
  cup: [[0.2, 0], [0.19, 0.06], [0.28, 0.1], [0.42, 0.34], [0.46, 0.68], [0.5, 1]],
  beaker: [[0.3, 0], [0.29, 0.04], [0.3, 0.3], [0.33, 0.65], [0.38, 1]],
  gu: [[0.26, 0], [0.23, 0.08], [0.14, 0.26], [0.13, 0.42], [0.13, 0.55], [0.17, 0.72], [0.27, 0.9], [0.4, 1]],
  goblet: [[0.25, 0], [0.24, 0.03], [0.08, 0.08], [0.05, 0.2], [0.08, 0.3], [0.05, 0.4], [0.1, 0.48], [0.26, 0.6], [0.31, 0.78], [0.29, 1]],
  chalice: [[0.36, 0], [0.34, 0.04], [0.13, 0.12], [0.08, 0.25], [0.15, 0.36], [0.08, 0.46], [0.12, 0.54], [0.3, 0.68], [0.36, 0.84], [0.4, 1]],
  tankard: [[0.42, 0], [0.44, 0.04], [0.38, 0.09], [0.37, 0.3], [0.355, 0.6], [0.34, 0.88], [0.36, 0.95], [0.35, 1]],
  basin: [[0.9, 0], [0.88, 0.05], [1.05, 0.14], [1.4, 0.45], [1.55, 0.78], [1.75, 1]],
  urn: [[0.2, 0], [0.19, 0.03], [0.08, 0.09], [0.07, 0.15], [0.17, 0.23], [0.3, 0.44], [0.33, 0.6], [0.24, 0.72], [0.18, 0.76], [0.25, 0.84], [0.27, 0.86]],
  teapot: [[0.28, 0], [0.27, 0.04], [0.42, 0.16], [0.55, 0.42], [0.5, 0.68], [0.3, 0.84], [0.27, 0.86]],
  tureen: [[0.36, 0], [0.34, 0.05], [0.28, 0.1], [0.55, 0.26], [0.72, 0.46], [0.74, 0.62], [0.7, 0.66]],
  censer: [[0.3, 0.24], [0.42, 0.28], [0.52, 0.45], [0.5, 0.66], [0.42, 0.74], [0.46, 0.78]],
  ding: [[0.2, 0.34], [0.34, 0.37], [0.46, 0.5], [0.48, 0.68], [0.45, 0.84], [0.49, 0.87]],
  gui: [[0.42, 0], [0.4, 0.1], [0.32, 0.2], [0.42, 0.3], [0.5, 0.5], [0.46, 0.78], [0.5, 1]],
  hu: [[0.24, 0], [0.24, 0.08], [0.21, 0.12], [0.33, 0.28], [0.36, 0.44], [0.27, 0.64], [0.19, 0.8], [0.2, 0.92], [0.23, 1]],
  amphora: [[0.17, 0], [0.18, 0.03], [0.09, 0.07], [0.2, 0.22], [0.32, 0.42], [0.35, 0.58], [0.3, 0.69], [0.14, 0.76], [0.12, 0.86], [0.15, 0.94], [0.18, 1]],
  belly: [[0.18, 0], [0.19, 0.03], [0.13, 0.07], [0.24, 0.2], [0.34, 0.42], [0.36, 0.56], [0.29, 0.72], [0.18, 0.84], [0.17, 0.92], [0.21, 1]],
  hydria: [[0.17, 0], [0.18, 0.03], [0.1, 0.07], [0.22, 0.24], [0.34, 0.46], [0.36, 0.6], [0.28, 0.72], [0.13, 0.79], [0.11, 0.88], [0.19, 1]],
  krater: [[0.24, 0], [0.24, 0.05], [0.13, 0.1], [0.14, 0.16], [0.28, 0.26], [0.36, 0.4], [0.38, 0.6], [0.4, 0.8], [0.45, 0.94], [0.47, 1]],
  calyx: [[0.23, 0], [0.23, 0.05], [0.11, 0.09], [0.12, 0.15], [0.32, 0.25], [0.36, 0.36], [0.33, 0.46], [0.36, 0.7], [0.44, 0.92], [0.48, 1]],
  column: [[0.2, 0], [0.2, 0.05], [0.14, 0.09], [0.26, 0.24], [0.39, 0.46], [0.42, 0.6], [0.35, 0.74], [0.25, 0.82], [0.25, 0.94], [0.36, 0.97], [0.36, 1]],
  kylix: [[0.3, 0], [0.31, 0.05], [0.12, 0.1], [0.07, 0.24], [0.08, 0.42], [0.2, 0.5], [0.6, 0.62], [0.86, 0.8], [0.96, 1]],
  lekythos: [[0.13, 0], [0.13, 0.04], [0.07, 0.06], [0.13, 0.12], [0.17, 0.34], [0.175, 0.6], [0.12, 0.68], [0.04, 0.73], [0.035, 0.88], [0.08, 0.93], [0.085, 1]],
  oinochoe: [[0.18, 0], [0.18, 0.03], [0.14, 0.07], [0.26, 0.24], [0.33, 0.46], [0.27, 0.64], [0.15, 0.76], [0.12, 0.86], [0.17, 0.97]],
  alabastron: [[0.02, 0], [0.09, 0.03], [0.15, 0.18], [0.15, 0.45], [0.11, 0.72], [0.06, 0.84], [0.05, 0.92], [0.13, 0.985], [0.13, 1]],
  aryballos: [[0.16, 0], [0.18, 0.02], [0.4, 0.22], [0.47, 0.42], [0.36, 0.66], [0.14, 0.76], [0.12, 0.88], [0.34, 0.97], [0.34, 1]],
  pyxis: [[0.36, 0], [0.38, 0.04], [0.33, 0.1], [0.42, 0.3], [0.44, 0.5], [0.4, 0.62], [0.42, 0.64]],
  skyphos: [[0.3, 0], [0.31, 0.05], [0.28, 0.08], [0.46, 0.34], [0.55, 0.68], [0.56, 1]],
  psykter: [[0.18, 0], [0.18, 0.04], [0.12, 0.08], [0.12, 0.3], [0.32, 0.44], [0.4, 0.62], [0.32, 0.8], [0.16, 0.9], [0.15, 0.97], [0.18, 1]],
  phiale: [[1.2, 0], [1.3, 0.05], [2.6, 0.45], [2.9, 0.95], [3.0, 1]],
  flask: [[0.17, 0], [0.15, 0.04], [0.29, 0.2], [0.36, 0.42], [0.28, 0.66], [0.1, 0.78], [0.08, 0.9], [0.11, 1]],
  tall: [[0.1, 0], [0.11, 0.04], [0.17, 0.3], [0.2, 0.6], [0.16, 0.82], [0.1, 0.93], [0.12, 1]],
  round: [[0.12, 0], [0.3, 0.06], [0.5, 0.35], [0.5, 0.62], [0.32, 0.86], [0.24, 0.92], [0.28, 1]],
  tray: [[4.2, 0], [4.2, 0.1], [5.0, 0.3], [5.4, 0.7], [5.6, 1]],
  caster: [[0.24, 0], [0.24, 0.04], [0.12, 0.1], [0.28, 0.32], [0.24, 0.5], [0.2, 0.56], [0.21, 0.6], [0.2, 0.76], [0.1, 0.9], [0.03, 0.94], [0.05, 1]],
  mortar: [[0.42, 0], [0.42, 0.06], [0.32, 0.12], [0.34, 0.5], [0.42, 0.9], [0.5, 1]],
  jue: [[0.03, 0.34], [0.12, 0.36], [0.17, 0.5], [0.16, 0.68], [0.19, 0.84]],
  shade: [[0.2, 0], [0.2, 0.04], [0.1, 0.08], [0.24, 0.3], [0.3, 0.5], [0.24, 0.7], [0.13, 0.8], [0.13, 1]],
};

const PLANS: Readonly<Record<string, (a: number) => number>> = {
  oval: (a) => 1 / Math.hypot(Math.sin(a) / 1.18, Math.cos(a) / 0.84), square: (a) => 0.92 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** 0.82, octagon: (a) => 1 / Math.cos(((a + Math.PI / 8) % (Math.PI / 4)) - Math.PI / 8), lobed: (a) => 1 + 0.045 * Math.cos(6 * a), flat: (a) => 1 / Math.hypot(Math.sin(a), Math.cos(a) / 0.45),
};

const COVER_NAMES = Object.keys(COVERS), coverOf = (w: Words): string => COVER_NAMES.find((k) => w.has(k)) ?? 'plain';

/** A pot of the type `kind` with all that belongs to it. */
export function vessel(cast: Cast, w: Words, told: Told): void {
  const kind = Object.keys(OUTLINES).find((k) => w.has(k)) ?? 'jar', outline = OUTLINES[kind] ?? [], paints = paintsOf(w, told, 'glaze'), cover = COVERS[coverOf(w)]?.(told, paints.skin) ?? {}, main = cover.ground ?? paints.skin, gilt = paints.gilt ?? main;
  const wide = w.number('wide', 1), small = told.size.h > 0 && told.size.h < 0.14, plan = Object.entries(PLANS).find(([k]) => w.has(k))?.[1], shut = w.has('shut') || w.has('lid'), q = (small ? 0.75 : 1) * (cover.fine ?? 1) * Math.max(0.42, cast.fine), rows = Math.round(23 * q), cols = Math.max(w.has('tray') ? 30 : 0, Math.round(36 * q)), { relief, shade, band } = cover;
  const open = ['dish', 'bowl', 'basin', 'phiale', 'tray', 'cup', 'kylix', 'deep', 'skyphos'].some((k) => w.has(k));
  const o: PotOptions = { rows, cols, inside: shut ? 0 : Math.min(open ? 0.86 : 0.42, 0.93 - (STEMS[kind] ?? 0)), ...(plan ? { plan } : {}), ...(relief ? { relief } : {}), ...(shade ? { shade: (i, j) => shade((j / cols) % 1, i / (rows - 1)) } : {}), ...(band ? { paint: (i) => band(i / (rows - 1)) ?? main } : {}) };
  const line = outline.map(([r, y]): V2 => [r * wide, y]);
  cast.use(main);
  pot(cast, line, o);
  const smooth = curve(line, 2 * rows - 1), top = line[line.length - 1] ?? [0.3, 1], foot = line[0]?.[1] ?? 0, tall = top[1] - foot, at = (y: number): number => {
    for (let i = 1; i < smooth.length; i += 1) { const a = smooth[i - 1] ?? [0, 0], b = smooth[i] ?? a; if (b[1] >= y) return a[0] + (b[0] - a[0]) * Math.max(0, Math.min(1, (y - a[1]) / Math.max(1e-6, b[1] - a[1]))); }
    return top[0];
  };
  const from = STEMS[kind] ?? 0, wall: Wall = { at: (u, v, lift) => { const y = foot + (from + v * (1 - from)) * tall, a = u * 2 * Math.PI, r = (at(y) + (relief?.(((u % 1) + 1) % 1, from + v * (1 - from)) ?? 0) + lift) * (plan?.(a) ?? 1); return [r * Math.sin(a), y, r * Math.cos(a)]; }, round: (v) => (2 * Math.PI * Math.max(0.03, at(foot + (from + v * (1 - from)) * tall))) / (tall * (1 - from)) };
  cover.draw?.(new Brush(cast, wall, 0.003), told.seed);
  cast.as(cover.fittings ?? paints.cloth ?? main, () => { fittings(cast, w, at, top, told.seed); });
  if (w.has('lid')) cast.as(paints.cloth ?? main, () => { lid(cast, w, top, gilt, plan); });
}

/** Handles, spouts, feet and rings. */
function fittings(cast: Cast, w: Words, at: (y: number) => number, top: V2, seed: number): void {
  const side = w.has('left') ? -1 : 1, body = (y: number, k = 0.97): V2 => [at(y) * k, y], r = 0.03 * w.number('stout', 1), [lip, high] = top;
  // A pot's two handles from the shoulder to the neck; a jug's one, high over the lip; a krater's, a kylix's, a hydria's.
  if (w.has('ears')) for (const s of [-1, 1] as const) handle(cast, s, [body(high * 0.72), [at(high * 0.72) + 0.13, high * 0.78], [at(high * 0.8) + 0.16, high * 0.9], [at(high * 0.92) * 0.98, high * 0.93]], r);
  if (w.has('wings')) for (const s of [-1, 1] as const) handle(cast, s, [body(high * 0.55), [at(high * 0.55) + 0.12, high * 0.62], [at(high * 0.7) + 0.2, high * 0.95], [lip + 0.13, high * 1.12], [lip * 0.98, high * 0.98]], r * 0.9);
  if (w.has('volutes')) for (const s of [-1, 1] as const) { handle(cast, s, [body(high * 0.68), [at(high * 0.7) + 0.08, high * 0.72], [lip + 0.05, high * 0.92], [lip + 0.03, high * 1.1], [lip - 0.05, high * 1.06], [lip, high * 0.98]], r); cast.put([s * (lip + 0.0), high * 1.05, 0], rotX(90), 1, () => { cast.turn([[0, -0.045], [0.07, -0.045], [0.075, 0, 1], [0.07, 0.045], [0, 0.045]], 14); }); }
  if (w.has('loops')) for (const s of [-1, 1] as const) handle(cast, s, [body(high * 0.5), [at(high * 0.5) + 0.12, high * 0.55], [at(high * 0.62) + 0.12, high * 0.66], body(high * 0.66)], r);
  if (w.has('level')) for (const s of [-1, 1] as const) cast.put([0, high * 0.86, 0], I3, 1, () => { cast.stem([[s * at(high * 0.86) * 0.97, 0, 0.09], [s * (at(high * 0.86) + 0.13), 0.02, 0.07], [s * (at(high * 0.86) + 0.13), 0.02, -0.07], [s * at(high * 0.86) * 0.97, 0, -0.09]], [r, r * 0.8, r * 0.8, r], 7, {}, 3); });
  if (w.has('rings')) for (const s of [-1, 1] as const) { cast.ball([s * at(high * 0.66), high * 0.68, 0], [0.04, 0.05, 0.05], 8, 5); cast.stem(Array.from({ length: 9 }, (_, i): V3 => [s * (at(high * 0.6) + 0.03), high * 0.6 + 0.075 * Math.cos((i / 8) * 2 * Math.PI), 0.075 * Math.sin((i / 8) * 2 * Math.PI)]), Array.from({ length: 9 }, () => 0.013), 6, {}, 1); }
  // A lekythos has a short strap from the shoulder to the thin neck. A jug's handle reaches down to the belly.
  if (w.has('one') && w.has('lekythos')) handle(cast, side, [body(high * 0.68), [0.147, high * 0.71], [0.15, high * 0.825], [0.112, high * 0.87], body(high * 0.868)], r * 0.72);
  else if (w.has('one')) handle(cast, side, [body(high * 0.45), [at(high * 0.45) + 0.13, high * 0.52], [at(high * 0.6) + 0.22, high * 0.78], [lip + 0.14, high * 0.96], [lip * 0.96, high * 0.93]], r * 1.05);
  if (w.has('loop')) handle(cast, side, [body(high * 0.5), [at(high * 0.5) + 0.12, high * 0.6], [lip + 0.16, high * 1.08], [lip + 0.02, high * 1.1], [lip * 0.92, high * 0.98]], r * 0.95);
  if (w.has('grip')) handle(cast, side, [body(high * 0.24), [at(high * 0.24) + 0.17, high * 0.26], [at(high * 0.5) + 0.24, high * 0.56], [at(high * 0.7) + 0.19, high * 0.82], body(high * 0.8)], r * 1.15);
  if (w.has('bail')) cast.stem([[-lip * 0.95, high * 0.96, 0], [-lip * 1.25, high * 1.25, 0], [0, high * 1.62, 0], [lip * 1.25, high * 1.25, 0], [lip * 0.95, high * 0.96, 0]], [0.024, 0.02, 0.026, 0.02, 0.024], 7, {}, 4);
  if (w.has('spout')) cast.stem([[-side * at(high * 0.34) * 0.9, high * 0.32, 0], [-side * (at(high * 0.4) + 0.15), high * 0.42, 0], [-side * (at(high * 0.55) + 0.2), high * 0.72, 0], [-side * (at(high * 0.55) + 0.33), high * 0.94, 0]], [0.095, 0.075, 0.05, 0.04], 10, {}, 3);
  // The hoop over a bottle of the northern Peruvian coast, and the spout that rises from it.
  if (w.has('stirrup')) { const r = at(high * 0.8) * 0.72, y = high * 0.82; cast.stem([[-r, y, 0], [-r * 1.12, y + 0.17, 0], [-r * 0.7, y + 0.33, 0], [0, y + 0.4, 0], [r * 0.7, y + 0.33, 0], [r * 1.12, y + 0.17, 0], [r, y, 0]], [0.055, 0.05, 0.05, 0.055, 0.05, 0.05, 0.055], 10, {}, 3); cast.put([0, y + 0.37, 0], I3, 1, () => { cast.turn([[0.05, 0], [0.047, 0.22], [0.066, 0.31, 1], [0.045, 0.31], [0.035, 0.2]], 12); }); }
  if (w.has('swan')) cast.stem([[-side * at(high * 0.3) * 0.9, high * 0.3, 0], [-side * (at(high * 0.3) + 0.16), high * 0.36, 0], [-side * (at(high * 0.5) + 0.2), high * 0.66, 0], [-side * (at(high * 0.6) + 0.18), high * 0.9, 0], [-side * (at(high * 0.6) + 0.27), high * 1.0, 0]], [0.07, 0.055, 0.035, 0.03, 0.028], 9, {}, 3);
  if (w.has('beak')) cast.stem([[-side * lip * 0.4, high * 0.86, 0], [-side * lip * 1.05, high * 0.97, 0], [-side * lip * 1.7, high * 1.06, 0]], [lip * 0.62, lip * 0.46, lip * 0.16], 10, { front: [0, 1, 0], flat: 0.7 }, 3);
  if (w.has('trefoil')) for (const a of [0, 125, 235]) cast.put([0, high * 0.97, 0], rotY(a - side * 90), 1, () => { cast.stem([[0, -0.03, lip * 0.35], [0, 0.01, lip * 0.9], [0, 0.05, lip * (a === 0 ? 1.5 : 1.15)]], [lip * 0.6, lip * 0.52, lip * 0.24], 9, { front: [0, 1, 0], flat: 0.55 }, 2); });
  const legs = w.number('legs', 0), low = at(high * 0.36);
  for (let i = 0; i < legs; i += 1) { const a = (i / legs) * 2 * Math.PI + (legs === 4 ? Math.PI / 4 : Math.PI), x = Math.sin(a), z = Math.cos(a), blade = w.has('jue'); cast.stem([[x * low * 0.72, high * 0.46, z * low * 0.72], [x * low * 0.82, high * 0.28, z * low * 0.82], [x * low * (blade ? 1.25 : 0.86), 0, z * low * (blade ? 1.25 : 0.86)]], blade ? [0.035, 0.034, 0.012] : [0.075, 0.062, 0.055], 9, {}, 2); }
  if (w.has('upright')) for (const s of [-1, 1] as const) cast.stem([[s * lip * 0.9, high * 0.98, 0.075], [s * lip * 0.9, high * 1.17, 0.07], [s * lip * 0.9, high * 1.17, -0.07], [s * lip * 0.9, high * 0.98, -0.075]], [0.026, 0.024, 0.024, 0.026], 6, {}, 3);
  if (w.has('posts')) for (const s of [-1, 1] as const) { cast.bar([[0, high * 0.8, s * 0.1], [0, high * 1.02, s * 0.1]], [0.014, 0.014], 6); cast.ball([0, high * 1.05, s * 0.1], [0.035, 0.04, 0.035], 8, 5); }
  if (w.has('masks')) for (const s of [-1, 1] as const) { cast.ball([s * at(high * 0.66), high * 0.66, 0], [0.05, 0.07, 0.07], 10, 6); cast.stem([[s * (at(high * 0.66) + 0.03), high * 0.7, 0], [s * (at(high * 0.66) + 0.1), high * 0.76, 0], [s * (at(high * 0.66) + 0.05), high * 0.84, 0]], [0.028, 0.024, 0.014], 7); }
  if (w.has('dragon')) for (const s of [-1, 1] as const) cast.stem([body(high * 0.3) as unknown as V3, [s * (at(high * 0.4) + 0.1), high * 0.46, 0], [s * (at(high * 0.6) + 0.07), high * 0.66, 0], [s * (at(high * 0.8) + 0.13), high * 0.84, 0.02 * (seed % 2)], [s * (at(high * 0.8) + 0.05), high * 0.96, 0]].map((p, i) => (i === 0 ? [s * p[0], p[1], 0] : p) as V3), [0.03, 0.034, 0.026, 0.034, 0.02], 8, {}, 3);
}

/** A lid with its knob, over the mouth. */
function lid(cast: Cast, w: Words, [r, y]: V2, gilt: Paint, plan?: (a: number) => number): void {
  const bend = plan ? { bend: (p: V3, a: number): V3 => { const k = plan(a); return [p[0] * k, p[1], p[2] * k]; } } : {}, tall = w.has('steep') ? 0.9 : w.has('low') ? 0.24 : 0.5;
  cast.turn([[r * 1.06, y - 0.005], [r * 1.08, y + 0.02, 1], [r * 0.98, y + 0.035], [r * 0.86, y + r * tall * 0.5], [r * 0.5, y + r * tall * 0.86], [r * 0.2, y + r * tall], [0.02, y + r * tall]], 28, bend);
  cast.as(gilt, () => { cast.put([0, y + r * tall, 0], I3, r, () => { if (w.has('beast')) { cast.ball([0, 0.16, -0.06], [0.16, 0.14, 0.26], 10, 6); cast.ball([0, 0.32, 0.16], [0.12, 0.13, 0.13], 10, 6); } else cast.turn([[0.12, -0.02], [0.08, 0.05], [0.19, 0.16], [0.17, 0.27], [0.06, 0.34], [0, 0.36]], 14); }); });
}

/** A plate set up on its edge, its face to the visitor, on a small stand. */
const plate: Maker = (cast, w, told) => {
  const paints = paintsOf(w, told, 'glaze'), cover = COVERS[coverOf(w)]?.(told, paints.skin) ?? {}, n = Math.round(44 * (cover.fine ?? 1)), rows = Math.round(13 * (cover.fine ?? 1)), oval = w.has('oval') ? 0.76 : 1;
  cast.put([0, 0.5 * oval, 0], rotX(-9), 1, () => {
    cast.use(cover.ground ?? paints.skin);
    // Its middle a shallow well, its rim nearly level; `t` 0 at the middle and 1 at the edge.
    // A single slope from the eighth ring keeps the chords of the painted figures above the glaze.
    const conical = w.has('manises') || w.has('maiolica');
    const rise = (t: number): number => conical ? 0.083 * Math.max(0, 3 * t - 2) : t < 0.62 ? 0 : t < 0.72 ? (t - 0.62) * 0.55 : 0.055 + (t - 0.72) * 0.1;
    const at = (t: number, u: number, lift = 0): V3 => { const a = u * 2 * Math.PI, well = rise(t), r = 0.5 * t * (1 + (w.has('lobed') && t > 0.7 ? 0.03 * Math.cos(12 * a) : 0)); return [r * Math.sin(a), r * Math.cos(a) * oval, well + (cover.relief?.(u, t) ?? 0) * 0.5 + lift]; };
    cast.lattice(rows, n, (i, j) => at(i / (rows - 1), j / n), { wrap: true });
    cast.lattice(3, n, (i, j) => { const p = at(i < 1 ? mix(1, 0.7, i) : mix(0.7, 0, i - 1), j / n); return [p[0], p[1], p[2] - mix(0.008, 0.03, Math.min(1, i))]; }, { wrap: true });
    cover.draw?.(new Brush(cast, { at: (u, v, lift) => at(Math.max(0, 1 - v), -u, lift), round: (v) => 2 * Math.PI * Math.max(0.05, 1 - v) }, 0.002), told.seed);
    // What is painted in the well, upright.
    const side = cover.picture ?? 0.62;
    cover.well?.(new Brush(cast, flat(side, side * oval, -side * 0.5 * oval, 0.004), 0.002), told.seed);
  });
  if (!w.has('wall')) cast.as(paints.base ?? painted('#3a2c24'), () => { for (const s of [-1, 1]) cast.stem([[s * 0.16, 0.02, 0.1], [s * 0.16, -0.02, 0.0], [s * 0.14, 0.02, -0.12], [s * 0.1, 0.3, -0.14]], [0.014, 0.014, 0.014, 0.01], 6, {}, 3); });
};

export const VESSELS: Readonly<Record<string, Maker>> = { vessel, plate, pot: vessel };
