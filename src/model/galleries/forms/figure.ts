/**
 * A figure in the round from a short record of what it is: how it stands, what its arms do, its head, dress, jewels, what it holds, what it stands on and what
 * shines behind it. A record is plain data (./read-figure.ts writes it from the museum's); the same one always gives the same bytes. Worker-safe.
 */
import { tilt } from '../../collection/roman/frame.js';
import { add, dot, I3, mad, mix, norm, rot, rotY, smooth } from '../../collection/sculpture/vec.js';
import type { M3, V3 } from '../../collection/sculpture/vec.js';
import { aura, cloud, dwarf, lotus, pierced, plinth, rock, steps, stool, throne } from './bases.js';
import type { Aura, Base } from './bases.js';
import { birdHead, muzzle } from './beast.js';
import type { Kind } from './beast.js';
import { bareLimb, bareTrunk, flesh, foot, hand, headAt } from './body.js';
import type { Build, Flesh } from './body.js';
import type { Cast, Paint } from './cast.js';
import { armlet, band, fall, kneeling, lap, ringOn, robe, skirt, sleeve, wound } from './dress.js';
import type { Folds } from './folds.js';
import { beard, hair, wear } from './hair.js';
import type { Hair, Worn } from './hair.js';
import { face, headPaints } from './head.js';
import type { HeadSpec, Look } from './head.js';
import { held } from './held.js';
import type { Held } from './held.js';
import { bones, seatOf } from './pose.js';
import type { Arm, Bones, Limb, Stance } from './pose.js';
import { lean as slope } from './shell.js';

export type Role = 'skin' | 'cloth' | 'cloak' | 'hair' | 'gilt' | 'base' | 'lips' | 'white' | 'dark';
export type Paints = Readonly<Partial<Record<Role, Paint>>> & { readonly skin: Paint };

export interface HeadOf {
  readonly look: Look;
  readonly hair: Hair;
  readonly worn?: Worn;
  /** Millimetres of beard under the chin. */
  readonly beard?: number;
  readonly curl?: boolean;
  readonly eyes?: 'open' | 'low' | 'shut';
  readonly long?: boolean;
  readonly age?: number;
  readonly broken?: number;
  /** Times a living head's size on this body. */
  readonly size?: number;
  readonly tilt?: V3;
  /** A god's animal head in place of a man's. */
  readonly beast?: Kind | 'falcon' | 'ibis' | 'cock';
}

/** A garment: which, how it folds, and where it ends. */
export interface Garment {
  readonly g: 'robe' | 'one shoulder' | 'cloak' | 'coat' | 'skirt' | 'wound' | 'lap' | 'knees' | 'sleeves' | 'hose' | 'tunic' | 'fall';
  readonly folds?: Folds;
  readonly deep?: number;
  readonly hem?: number;
  readonly top?: number;
  readonly cling?: number;
  readonly taut?: number;
  readonly grow?: number;
  readonly flare?: number;
  readonly open?: number;
  readonly loose?: number;
  readonly to?: number;
  readonly low?: boolean;
  /** Only its front, so many degrees to each side. */
  readonly only?: number;
  readonly roll?: number;
  readonly as?: Role;
}
export type Deck = 'necklace' | 'collar' | 'beads' | 'belt' | 'sash' | 'scarf' | 'stole' | 'armlets' | 'anklets' | 'thread' | 'garland' | 'chains' | 'cross' | 'girdle' | 'buttons' | 'medal' | 'tail' | 'feathers' | 'locks';

export interface FigureSpec {
  readonly stance: Stance;
  readonly arms: readonly Arm[];
  readonly sway?: number;
  readonly lean?: number;
  readonly turn?: number;
  readonly wide?: number;
  readonly build?: Build;
  readonly head: HeadOf | null;
  readonly wear: readonly Garment[];
  readonly deck?: readonly Deck[];
  readonly hold?: readonly (Held | null)[];
  readonly base?: Base;
  /** The base's share of the whole height. */
  readonly high?: number;
  readonly aura?: Aura;
  /** How much of the legs is left on a broken one: 0.3 to the thigh. */
  readonly cut?: number;
  readonly shod?: boolean;
  /** Only head and breast, on a foot. */
  readonly bust?: boolean;
  /** Lays its limbs anew, for a pose that no other work has. */
  readonly limbs?: (b: Bones) => Bones;
  readonly seed: number;
}

/** How closely it is worked: 1 for a statue as large as life, less for a statuette. */
const rowsOf = (n: number, q: number): number => Math.max(5, Math.round(n * q));

function dressed(cast: Cast, body: Flesh, s: FigureSpec, paints: Paints, q: number): void {
  const { bones: b } = body, seated = b.pelvis[1] < 0.6, breast = b.chest[1] - 0.15, robed = s.wear.some((w) => (w.g === 'robe' || w.g === 'tunic' || w.g === 'coat') && w.low !== true && w.top === undefined), whole = s.wear.some((w) => w.g === 'robe' || w.g === 'one shoulder'), one = s.wear.some((w) => w.g === 'one shoulder'), coated = s.wear.some((w) => w.g === 'coat');
  const sleeves = s.wear.find((w) => w.g === 'sleeves'), hose = s.wear.find((w) => w.g === 'hose'), over = s.wear.some((w) => w.g === 'lap' || w.g === 'knees' || (w.g === 'wound' && (w.to ?? 0.92) > 0.8)), skirted = s.wear.find((w) => w.g === 'skirt' || w.g === 'tunic');
  const hem = Math.min(...s.wear.map((w) => (w.g === 'robe' || w.g === 'one shoulder' || w.g === 'skirt' || w.g === 'tunic' ? (w.hem ?? 0.1) : 9)));
  const paintOf = (w: Garment): Paint => paints[w.as ?? 'cloth'] ?? paints.cloth ?? paints.skin;
  let place: ((t: number, a: number) => V3) | null = null;
  // The skin that shows.
  if (s.bust === true) {
    // Under an open coat the shirt shows.
    if (!robed) place = bareTrunk(cast, body, { rows: 16, cols: 30 }, -1); else if (coated) cast.as(paints.white ?? paints.skin, () => { bareTrunk(cast, body, { rows: 9, cols: 18 }, -1); });
    b.arms.forEach((l, i) => { if (!one || i !== 1) bareLimb(cast, body, l, { rows: 14, cols: 11 }, false); });
  } else if (robed && coated) cast.as(paints.white ?? paints.skin, () => { bareTrunk(cast, body, { rows: 9, cols: 16 }, 0.14); });
  else if (!robed) { const least = Math.max(q, cast.fine < 0.42 ? 0.5 : 0.7); place = bareTrunk(cast, body, { rows: rowsOf(one ? 16 : 23, least), cols: rowsOf(one ? 26 : 30, least) }, seated || s.stance === 'recline' ? 0.05 : 0.14); }
  if (s.bust !== true) b.legs.forEach((l, i) => {
    const side = i === 0 ? -1 : 1;
    if (over) { if (s.cut === undefined && s.stance === 'lotus') return; }
    if (hose) { bareHose(cast, body, l, paintOf(hose), q); }
    else if (s.cut !== undefined) bareLimb(cast, body, { ...l, left: s.cut }, { rows: rowsOf(17, q), cols: rowsOf(13, q) }, true);
    else if (!over && !(whole && hem < 0.45)) bareLimb(cast, body, l, { rows: rowsOf(17, q), cols: rowsOf(13, q) }, true, skirted && hem < 0.7 ? 0.45 : undefined);
    else if (l.end[1] < 0.3) bareLimb(cast, body, l, { rows: rowsOf(14, q), cols: rowsOf(12, q) }, true, 0.76);
    if (s.cut === undefined) { const step = (): void => { foot(cast, l, side, 1, q > 0.7 ? 1 : 0, s.shod === true); }; const p = s.shod === true ? paints.dark : undefined; if (p) cast.as(p, step); else step(); }
  });
  if (s.bust !== true) b.arms.forEach((l, i) => {
    const side = i % 2 === 0 ? -1 : 1, covered = i < 2 && (robed || (one && i === 1));
    if (sleeves && i < 2) sleeve(cast, body, l, { q, grow: sleeves.grow ?? 0.012, deep: sleeves.deep ?? 0.007, loose: sleeves.loose ?? 0, to: sleeves.to ?? 0.94, seed: s.seed + i, paint: paintOf(sleeves) });
    if (!(sleeves && i < 2 && (sleeves.to ?? 0.94) > 0.9)) bareLimb(cast, body, l, { rows: rowsOf(13, q), cols: rowsOf(10, q) }, false, covered && l.left >= 1 ? 0.42 : undefined);
    hand(cast, l, side, 1, q > 0.7 ? 1 : 0);
  });
  // Its clothes.
  for (const [k, w] of s.wear.entries()) {
    // A cloth under another is seen only at its ends.
    const under = s.wear.some((v, i) => i > k && v.g === 'one shoulder'), common = { q: under ? q * 0.68 : q, deep: w.deep ?? 0.012, folds: w.folds ?? 'swag', seed: s.seed + 7 * k, paint: paintOf(w) } as const;
    const opt = { ...(w.cling === undefined ? {} : { cling: w.cling }), ...(w.taut === undefined ? {} : { taut: w.taut }), ...(w.grow === undefined ? {} : { grow: w.grow }), ...(w.flare === undefined ? {} : { flare: w.flare }), ...(w.only === undefined ? {} : { only: w.only }) }, seat = seatOf(s.stance);
    // A bust ends above what is tied about the hips.
    if (s.bust === true && (w.g === 'skirt' || w.g === 'wound' || w.g === 'lap' || w.g === 'knees' || w.g === 'fall')) continue;
    switch (w.g) {
      case 'robe': case 'tunic': place = robe(cast, body, { ...common, ...opt, ...(s.bust === true && under ? { grow: 0, taut: 0, cling: 9 } : {}), hem: s.bust === true ? breast + (under ? 0.02 : 0) : seated ? (s.stance === 'kneel' ? 0.02 : 0.05 + seat) : (w.hem ?? 0.1), arms: sleeves === undefined && w.top === undefined, bare: w.top !== undefined ? 'bodice' : w.low === true ? 'low' : 'none', roll: w.roll ?? 0.009 }); break;
      case 'one shoulder': robe(cast, body, { ...common, ...opt, hem: s.bust === true ? breast - 0.01 : seated ? (s.stance === 'kneel' ? 0.02 : 0.05 + seat) : (w.hem ?? 0.1), ...(s.bust === true ? { grow: 0.026 } : {}), bare: 'right', roll: w.roll ?? 0.01 }); break;
      case 'cloak': robe(cast, body, { ...common, ...opt, hem: s.bust === true ? breast - 0.01 : seated ? 0.04 + seat : (w.hem ?? 0.14), grow: w.grow ?? 0.024, open: w.open ?? 42, cling: w.cling ?? 0.15 }); break;
      case 'coat': place = robe(cast, body, { ...common, ...opt, hem: s.bust === true ? breast : seated ? 0.04 + seat : (w.hem ?? 0.5), arms: false, grow: w.grow ?? 0.016, open: w.open ?? 6, cling: w.cling ?? 0.6, taut: w.taut ?? 0.5, flare: w.flare ?? 0.16 }); break;
      case 'skirt': if (seatOf(s.stance) > 0) kneeling(cast, body, { ...common, ...opt, hem: w.hem ?? 0.12 }); else skirt(cast, body, { ...common, ...opt, hem: w.hem ?? 0.12, top: w.top ?? b.pelvis[1] + 0.07 }); break;
      case 'wound': wound(cast, body, { q, to: w.to ?? 0.92, grow: w.grow ?? 0.01, deep: w.deep ?? 0.008, seed: s.seed, paint: paintOf(w) }); break;
      case 'lap': lap(cast, body, { ...common, ...opt }); break;
      case 'knees': kneeling(cast, body, { ...common, ...opt, hem: w.hem ?? 0.12 }); break;
      case 'fall': { const l = b.arms[w.to ?? 1]; if (l) cast.as(paintOf(w), () => { gathered(cast, l, b); fall(cast, [mad(l.joint, norm(l.face), 0), mad(l.end, l.tip, -0.03)], [w.hem ?? 0.55, (w.hem ?? 0.55) * 0.86], [l.root[0] < 0 ? -1 : 1, 0, 0.35], { rows: 5, cols: 10, deep: 0.014 }); }); break; }
      case 'sleeves': case 'hose': break;
    }
  }
  if (place) decked(cast, body, s, paints, place, whole);
}

/** A cloak gathered on the shoulder of the arm it hangs from: rolls from the breast over the shoulder and down behind the arm to its bend. */
function gathered(cast: Cast, l: Limb, b: Bones): void {
  const s = l.root[0] < 0 ? -1 : 1, up = l.root;
  for (let i = 0; i < 4; i += 1) {
    const k = i - 1.5, line: V3[] = [[up[0] - s * (0.05 - 0.012 * k), up[1] - 0.17 - 0.02 * i, up[2] + 0.115], [up[0] - s * (0.03 - 0.026 * k), up[1] - 0.04, up[2] + 0.12], [up[0] - s * (0.02 - 0.03 * k), up[1] + 0.062, up[2] + 0.03], [up[0] - s * (0.02 - 0.03 * k), up[1] + 0.03, up[2] - 0.09], [up[0] + s * (0.03 + 0.02 * k), mix(up[1], l.joint[1], 0.5), up[2] - 0.11], [l.joint[0] + s * 0.02, l.joint[1] + 0.03 * k, l.joint[2] - 0.06], mad(l.joint, norm(l.face), 0.04)];
    cast.stem(line, [0.012, 0.024, 0.03, 0.03, 0.028, 0.026, 0.02], 7, { flat: 0.8 }, 3);
  }
  cast.ball([up[0] - s * 0.045, up[1] - 0.0, b.chest[2] + 0.13], [0.03, 0.03, 0.014], 10, 6);
}

function bareHose(cast: Cast, body: Flesh, l: Limb, paint: Paint, q: number): void {
  cast.as(paint, () => { bareLimb(cast, body, l, { rows: rowsOf(16, q), cols: rowsOf(14, q) }, true, undefined); });
}

/** Jewels and scarves. */
function decked(cast: Cast, body: Flesh, s: FigureSpec, paints: Paints, place: (t: number, a: number) => V3, robed: boolean): void {
  const { bones: b } = body, bust = s.bust === true, gold = paints.gilt ?? paints.skin, cloth = paints.cloak ?? paints.cloth ?? paints.skin, seated = b.pelvis[1] < 0.6, waist = bust ? 0 : robed ? 0.55 : seated ? 0.3 : 0.4;
  for (const d of s.deck ?? []) {
    cast.as(d === 'scarf' || d === 'stole' || d === 'sash' ? cloth : d === 'buttons' || d === 'medal' ? gold : gold, () => {
      switch (d) {
        case 'necklace': ringOn(cast, place, 0.93, 0.011, { from: -150, to: 150, drop: 0.14 }); ringOn(cast, place, 0.9, 0.015, { from: -56, to: 56, drop: 0.15, beads: 9 }); break;
        case 'collar': for (const [t, r] of [[0.94, 0.012], [0.9, 0.013], [0.86, 0.014], [0.82, 0.015]] as const) ringOn(cast, place, t, r, { from: -165, to: 165, drop: 0.07 }); break;
        case 'beads': ringOn(cast, place, 0.93, 0.011, { from: -100, to: 100, drop: 0.3, beads: 25 }); break;
        case 'belt': ringOn(cast, place, waist, 0.016, { up: 0.002 }); break;
        case 'girdle': ringOn(cast, place, waist, 0.013, { up: 0.004 }); ringOn(cast, place, waist - 0.035, 0.012, { from: -100, to: 100, drop: 0.03, beads: 17, up: 0.008 }); break;
        case 'chains': for (const side of [-1, 1]) band(cast, [mad(place(0.86, side * 0.5), [0, 0, 1], 0.01), mad(place(0.55, side * 0.2), [0, 0, 1], 0.014), mad(place(0.34, 0), [0, 0, 1], 0.02), mad(place(0.2, -side * 0.5), [0, 0, 1], 0.03)], 0.018, [0, 0, 1], 0.7); cast.ball(mad(place(0.36, 0), [0, 0, 1], 0.02), [0.026, 0.026, 0.012], 10, 5); break;
        case 'thread': band(cast, [mad(place(0.88, 0.9), [0, 0, 1], 0.004), mad(place(0.66, 0.35), [0, 0, 1], 0.004), mad(place(0.46, -0.25), [0, 0, 1], 0.004), mad(place(0.34, -1.1), [0, 0, 1], 0.004)], 0.014, [0, 0, 1], 0.7); break;
        case 'garland': band(cast, [mad(place(0.86, -0.7), [0, 0, 1], 0.012), mad(place(0.5, -0.5), [0, 0, 1], 0.02), [0, b.legs[0].joint[1] - 0.05, 0.16], mad(place(0.5, 0.5), [0, 0, 1], 0.02), mad(place(0.86, 0.7), [0, 0, 1], 0.012)], 0.034, [0, 0, 1], 0.8); break;
        case 'cross': case 'medal': cast.ball(mad(place(0.7, d === 'medal' ? 0.45 : 0), [0, 0, 1], 0.008), [0.02, 0.026, 0.008], 8, 5); break;
        case 'buttons': for (let i = 0; i < 7; i += 1) cast.ball(mad(place(0.86 - 0.075 * i, 0.06), [0, 0, 1], 0.003), [0.009, 0.009, 0.006], 6, 4); break;
        // The feathered dress of Egypt's goddesses and porters: rows of points in the colours of the paint, a plain skirt below.
        case 'feathers': {
          const hues = [paints.cloak ?? cloth, paints.gilt ?? cloth, paints.lips ?? cloth], n = 21;
          for (let i = 0; i < 12; i += 1) for (let j = 0; j < n; j += 1) {
            const v = 0.4 + 0.034 * i, a = ((j + 0.5 * (i % 2)) / n) * 2 * Math.PI, w = (Math.PI / n) * 0.8, lift = (t: number, u: number): V3 => mad(place(t, u), [Math.sin(u), 0, Math.cos(u)], 0.0025);
            cast.as(hues[(i + (j % 2)) % 3] ?? cloth, () => { const q = [lift(v + 0.03, a - w), lift(v, a), lift(v + 0.03, a + w)].map((p) => cast.vertex(p[0], p[1], p[2], Math.sin(a), 0.1, Math.cos(a))); cast.tri(q[0] ?? 0, q[1] ?? 0, q[2] ?? 0); });
          }
          cast.as(hues[0] ?? cloth, () => { for (let j = 0; j < 22; j += 1) { const a = (j / 22) * 2 * Math.PI; band(cast, [0.03, 0.14, 0.26, 0.37].map((t) => mad(place(t, a), [Math.sin(a), 0, Math.cos(a)], 0.001)), 0.02, [Math.sin(a), 0, Math.cos(a)], 0.1); } });
          break;
        }
        case 'sash': band(cast, [mad(place(waist, -1.3), [-1, 0, 0.2], 0.01), mad(place(waist - 0.03, 0), [0, 0, 1], 0.016), mad(place(waist, 1.3), [1, 0, 0.2], 0.012), [0.2, Math.max(0.05, b.pelvis[1] - 0.3), 0.06], [0.19, Math.max(0.03, b.pelvis[1] - 0.55), 0.08]], 0.05); break;
        case 'tail': band(cast, [mad(place(waist, 0), [0, 0, 1], 0.014), [b.pelvis[0], Math.max(0.1, b.pelvis[1] - 0.25), 0.13], [b.pelvis[0], Math.max(0.06, b.pelvis[1] - 0.6), 0.12]], 0.05); break;
        case 'armlets': b.arms.forEach((l) => { armlet(cast, l, 0.25, 0.046, 0.009, 1.8); armlet(cast, l, 0.95, 0.028, 0.009, 1.2); }); break;
        // Hair let loose in the dance: a fan of long locks to either side.
        case 'locks': for (const x of [-1, 1]) for (let i = 0; i < 7; i += 1) { const a = 0.44 - 0.125 * i, l = 0.66 - 0.02 * Math.abs(i - 2), o: V3 = [b.neck[0] + x * 0.05, b.neck[1] + 0.21 - 0.018 * i, b.neck[2] - 0.07]; cast.bar([0, 0.25, 0.5, 0.75, 0.94, 1].map((t): V3 => [o[0] + x * l * t * Math.cos(a), o[1] + l * t * Math.sin(a) + 0.02 * Math.sin(t * 9 + i) - 0.05 * t * t, o[2] - 0.02 * t]), [0.013, 0.013, 0.012, 0.012, 0.018, 0.005], 5, { flat: 0.7 }); } break;
        case 'anklets': b.legs.forEach((l) => { armlet(cast, l, 0.96, 0.035, 0.01, 1.2); }); break;
        // The broad scarf of a standing bodhisattva: over both shoulders, down either side to the feet, and in two loops across the thighs.
        case 'stole': {
          const all = body.robed.all(), on = (x: number, y: number, out: number): V3 => { let z = 0.5; for (let i = 0; i < 24; i += 1) { const gap = body.robed.evalList(all, body.robed.count, x, y, z) - out; if (gap < 0.002 || z < -0.2) break; z -= gap; } return [x, y, z]; };
          b.arms.slice(0, 2).forEach((l, i) => {
            const x = i === 0 ? -1 : 1, hip = b.pelvis[1], breast = on(x * 0.115, b.chest[1] + 0.03, 0.036);
            band(cast, [[x * 0.06, b.neck[1] - 0.01, b.neck[2] - 0.1], add(l.root, [x * -0.075, 0.085, -0.01]), [x * 0.115, b.chest[1] + 0.13, breast[2] - 0.02], breast], 0.09, [x * 0.2, 1, 0.5], 0.2);
            band(cast, [[x * 0.115, b.chest[1] + 0.12, breast[2] - 0.016], breast, on(x * 0.125, b.waist[1], 0.032), on(x * 0.15, hip - 0.08, 0.04), [x * 0.175, hip - 0.4, 0.1], [x * 0.18, 0.3, 0.09], [x * 0.2, 0.1, 0.08]], 0.085, [x * 0.35, 0, 1], 0.2);
          });
          for (const [y, drop] of [[0.02, 0.24], [-0.14, 0.34]] as const) band(cast, [-1, -0.62, 0, 0.62, 1].map((u) => on(u * 0.16, b.pelvis[1] + y - drop * (1 - u * u), 0.034)), 0.05, [0, 0, 1], 0.4);
          break;
        }
        case 'scarf': b.arms.slice(0, 2).forEach((l, i) => {
          const x = i === 0 ? -1 : 1, low = seated ? 0.03 : 0.12;
          band(cast, [mad(place(0.88, x * 0.95), [0, 1, 0], 0.012), add(l.root, [x * 0.03, 0.03, 0.05]), add(l.joint, [x * 0.045, 0.02, -0.02]), add(l.end, [x * 0.05, -0.02, -0.03]), [l.end[0] + x * 0.09, mix(l.end[1], low, 0.45), l.end[2] * 0.4], [l.end[0] + x * 0.05, mix(l.end[1], low, 0.8), 0.02], [l.end[0] + x * 0.12, low, 0.03]], 0.058, [x, 0, 0.6], 0.2);
        }); break;
      }
    });
  }
}

function headed(cast: Cast, body: Flesh, s: FigureSpec, h: HeadOf, paints: Paints, fine: boolean, small: boolean): V3 {
  const { bones: b } = body, lean: M3 = h.tilt ? tilt(h.tilt[0], h.tilt[1], h.tilt[2]) : I3, k = (h.size ?? 1) * 0.001, at = add(headAt(b, lean), [0, 0.085 * ((h.size ?? 1) - 1), 0]);
  const spec: HeadSpec = { look: h.look, seed: s.seed, female: s.build?.female === true, child: s.build?.child === true, longEars: h.long === true, ...(h.eyes ? { eyes: h.eyes } : {}), ...(h.age === undefined ? {} : { age: h.age }), ...(h.broken === undefined ? {} : { worn: h.broken }) };
  const { beast } = h;
  if (beast !== undefined) {
    cast.put(add(at, [0, -0.02, -0.02]), lean, h.size ?? 1, () => { const more = { ...(paints.hair ? { mane: paints.hair } : {}), ...(paints.white ? { horn: paints.white } : {}), ...(paints.dark ? { dark: paints.dark } : {}) }; if (beast === 'falcon' || beast === 'ibis' || beast === 'cock') birdHead(cast, beast, 0.27); else muzzle(cast, beast, beast === 'elephant' ? 0.36 : 0.27, fine ? 1 : 0.8, more); });
    cast.put(at, lean, k, () => { if (h.hair !== 'none') hair(cast, spec, h.hair, paints.hair ?? paints.skin, fine); if (h.worn) wear(cast, h.worn, paints.gilt ?? paints.skin, fine); });
    return at;
  }
  cast.put(at, lean, k, () => {
    face(cast, spec, headPaints(paints), fine, false, small, (p, n) => {
      // Where the neck runs into the breast it takes the body's light, or the skins would show where they cross.
      const share = smooth(-100, -124, p[1]), way = (v: V3): V3 => lean.map((m) => dot(m, v)) as unknown as V3;
      return share > 0 ? way(slope(body.whole, add(at, rot(lean, [p[0] * k, p[1] * k, p[2] * k])), rot(lean, n), share)) : n;
    });
    hair(cast, spec, h.hair, paints.hair ?? paints.skin, fine);
    if (h.beard !== undefined) beard(cast, spec, paints.hair ?? paints.skin, h.beard, h.curl === true, fine);
    if (h.worn) wear(cast, h.worn, paints.gilt ?? paints.skin, fine);
  });
  return at;
}

/** Builds the figure on its base; `w`, `h` and `d` are the work's own measures, which the base and what stands behind take up. */
export function figure(cast: Cast, s: FigureSpec, paints: Paints, w: number, h: number, d: number): void {
  const q = Math.max(0.6, Math.min(1, 0.55 + 0.4 * h)) * cast.fine, own = bones(s.stance, s.arms, { ...(s.sway === undefined ? {} : { sway: s.sway }), ...(s.wide === undefined ? {} : { wide: s.wide }), ...(s.lean === undefined ? {} : { lean: s.lean }), ...(s.turn === undefined ? {} : { turn: s.turn }) }), b = s.limbs?.(own) ?? own;
  const body = flesh(b, { ...(s.build ?? {}), ...(s.head ? {} : { beheaded: true }) }), seat = seatOf(s.stance), share = s.base === undefined || s.base === 'none' ? 0 : (s.high ?? 0.12);
  // Its height without a base: to the crown, which the base's share is measured against.
  const tall = b.neck[1] + (s.head ? 0.3 * (s.head.size ?? 1) + (s.head.worn === 'mukuta' || s.head.worn === 'white' || s.head.worn === 'double' ? 0.14 : 0) : 0.05), lift = (tall * share) / (1 - share);
  cast.put([0, lift, 0], I3, 1, () => {
    dressed(cast, body, s, paints, q);
    const at = s.head ? headed(cast, body, s, s.head, paints, s.bust === true && h > 0.25 && cast.fine > 0.8, h < 0.45 || cast.fine < 0.8) : mad(b.neck, [0, 1, 0], 0.16);
    s.hold?.forEach((what, i) => {
      const l = b.arms[i];
      if (!what || !l || l.left < 1) return;
      const grip = add(l.end, add(rot(I3, [l.tip[0] * 0.07, l.tip[1] * 0.07, l.tip[2] * 0.07]), [l.face[0] * 0.022, l.face[1] * 0.022, l.face[2] * 0.022]));
      cast.as(paints.gilt ?? paints.skin, () => { cast.put(grip, rotY(l.root[0] < 0 ? -12 : 12), 1, () => { if (what === 'child') cast.put([l.root[0] < 0 ? 0.03 : -0.03, -0.02, -0.1], rotY(l.root[0] < 0 ? 40 : -40), 1, () => { child(cast, s.seed, paints); }); else held(cast, what, grip[1]); }); });
    });
    if (s.aura) {
      // A child's wings are small; the ring of fire stands on the lotus the dwarf lies on.
      const { aura: kind } = s, low = cast.bounds(), back = Math.min(-0.16, low.min[2] * 0.7), small = kind === 'wings' && s.build?.child === true ? 0.58 : 1;
      cast.put([0, (1 - small) * (at[1] - 0.26), (1 - small) * back], I3, small, () => { aura(cast, kind, at, Math.max(at[1] + 0.2, low.max[1] - lift), s.base === 'dwarf' ? -0.36 * lift : 0.02, (w / h) * (tall + lift), back, s.seed, paints.gilt); });
    }
  });
  if (s.bust === true) socle(cast, s, paints, w, h, d);
  else seated(cast, s, b, paints, seat, lift, w, h, d);
}

/** A bust's foot: a turned socle, a block or a pin on a stand. */
function socle(cast: Cast, s: FigureSpec, paints: Paints, w: number, h: number, d: number): void {
  const { min, max } = cast.bounds(), high = (max[1] - min[1]) * (s.high ?? 0.14), scale = h / (max[1] - min[1] + high), r = 0.095, y = min[1] + 0.03;
  cast.as(paints.base ?? paints.skin, () => {
    if (s.base === 'none') return;
    cast.put([(min[0] + max[0]) / 2, min[1] - high, (min[2] + max[2]) / 2], I3, 1, () => {
      const top = y - min[1] + high;
      if (s.base === 'plinth' || s.base === 'slab') { cast.box([-Math.max(0.1, Math.min(0.3, (w / scale) * 0.4)), 0, -Math.max(0.09, Math.min(0.2, (d / scale) * 0.4))], [Math.max(0.1, Math.min(0.3, (w / scale) * 0.4)), top, Math.max(0.09, Math.min(0.2, (d / scale) * 0.4))]); return; }
      cast.turn([[r * 1.1, 0], [r * 1.1, 0.2 * high, 1], [r * 0.98, 0.26 * high], [r * 0.6, 0.45 * high], [r * 0.52, 0.66 * high], [r * 0.72, 0.84 * high], [r * 0.8, top]], 22);
    });
  });
}

/** What it stands or sits on, over the work's whole footprint. */
function seated(cast: Cast, s: FigureSpec, b: Bones, paints: Paints, seat: number, lift: number, w: number, h: number, d: number): void {
  const { min, max } = cast.bounds(), scale = h / Math.max(0.1, max[1]), own: V3 = [max[0] - min[0], 0, max[2] - min[2]], mid: V3 = [(min[0] + max[0]) / 2, 0, (min[2] + max[2]) / 2];
  const legs = b.legs.map((l) => [l.joint, l.end]).flat(), foots = Math.max(...legs.map((p) => Math.abs(p[0]))) * 2 + 0.2, deep = Math.max(...legs.map((p) => p[2])) - Math.min(-0.12, b.pelvis[2] - 0.12, ...legs.map((p) => p[2])) + 0.12;
  // As wide as the work, but no wider than a third beyond what stands on it.
  const across = Math.max(Math.min(w / scale, Math.max(own[0], foots) * 1.35), foots * 0.9), through = Math.max(Math.min(d / scale, Math.max(own[2], deep) * 1.35), deep * 0.9);
  // One who sits on the ground sinks a little into what is under him.
  const rise = lift > 0 && (s.stance === 'lotus' || s.stance === 'ease' || s.stance === 'lounge' || s.stance === 'recline' || s.stance === 'squat') ? 0.028 : 0;
  cast.as(paints.base ?? paints.skin, () => {
    if (seat > 0) cast.put([0, lift, b.pelvis[2] - 0.02], I3, 1, () => { if (s.base === 'lion throne' || s.base === 'throne') throne(cast, Math.min(across, 0.95), seat, 0.52, s.base === 'throne' ? seat + 0.62 : seat, s.base === 'lion throne'); else if (s.base === 'rock') cast.put([0, 0, 0], I3, 1, () => { rock(cast, 0.62, seat, 0.5, s.seed); }); else if (s.stance === 'pendant' || s.base === 'lotus' || s.base === 'stool') stool(cast, 0.6, seat, 0.48); else cast.box([-0.24, 0, -0.2], [0.24, seat, 0.2]); });
    if (lift <= 0) return;
    cast.put([mid[0] * 0.5, 0, mid[2]], I3, 1, () => {
      switch (s.base) {
        case 'lotus': lotus(cast, across, lift + rise * 0.6, through); break;
        case 'steps': steps(cast, across, lift, Math.max(through, 0.62 * across), s.arms.length > 2); break;
        case 'pierced': pierced(cast, across, lift + rise, through, paints.base?.age === 'glaze' && paints.cloth && paints.cloak ? [paints.cloth, paints.cloak, paints.skin] : []); break;
        case 'dwarf': lotus(cast, 0.66 * across, 0.64 * lift, 0.5 * across); cast.put([0, 0.62 * lift, 0], I3, 0.4 * lift, () => { dwarf(cast); }); break;
        case 'octagon': cast.put([0, 0, 0], rotY(22.5), [1, 1, through / across], () => { const r = across / 2 / 0.924; cast.turn([[r, 0], [r, 0.3 * lift, 1], [r * 0.9, 0.36 * lift, 1], [r * 0.9, 0.86 * lift, 1], [r * 0.97, 0.9 * lift, 1], [r * 0.97, lift, 1], [0, lift]], 8); }); break;
        case 'drum': case 'stool': cast.put([0, 0, 0], I3, [1, 1, through / across], () => { const r = across / 2; cast.turn([[r, 0], [r, 0.2 * lift, 1], [r * 0.94, 0.3 * lift], [r * 0.94, 0.8 * lift, 1], [r * 0.98, 0.88 * lift], [r * 0.96, lift, 1], [0, lift]], 28); }); break;
        case 'rock': rock(cast, across, lift * 1.02 + rise, through, s.seed); break;
        case 'cloud': cloud(cast, across, lift, through, s.seed); break;
        case 'slab': case 'mount': plinth(cast, across, lift, through, true); break;
        default: plinth(cast, across, lift, through); break;
      }
    });
  });
}

/** A child on the arm, looking out. */
function child(cast: Cast, seed: number, paints: Paints): void {
  cast.as(paints.cloth ?? paints.skin, () => { cast.bar([[0, -0.03, 0.02], [0, 0.08, 0], [0, 0.2, 0]], [0.085, 0.078, 0.05], 10, { flat: 0.8 }); });
  cast.as(paints.skin, () => {
    for (const side of [-1, 1]) { cast.bar([[side * 0.04, -0.01, 0.04], [side * 0.05, -0.02, 0.14], [side * 0.045, -0.13, 0.17], [side * 0.045, -0.15, 0.21]], [0.04, 0.033, 0.022, 0.018], 8); cast.bar([[side * 0.055, 0.18, 0], [side * 0.1, 0.1, 0.05], [side * 0.06, 0.14, 0.13]], [0.026, 0.021, 0.015], 7); }
    cast.put([0, 0.305, 0.03], I3, 0.00068, () => { const spec: HeadSpec = { look: 'plain', child: true, seed: seed + 3 }; face(cast, spec, { skin: paints.skin }, false); hair(cast, spec, 'short', paints.hair ?? paints.skin, false); });
  });
}
