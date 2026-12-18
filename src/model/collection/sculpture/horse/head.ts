/**
 * The head's masses. Where the shaffron and its cheek plates lie (the face from the poll to above the nostrils, the cheeks and jowls), the head
 * is the armour kit's own head loft drawn 6 mm inside itself, with what shows through the plates or stays under them modelled within a few
 * millimetres of it: the round cap of the poll, the eye standing out of its socket under the brow with the hollow above it, the facial crest,
 * the jowl's round plate. Below the cheek plates' lower edge and past the shaffron's end it is free: the channel between the jaw's two branches,
 * the chin, the lips and the mouth's line, the muzzle with its flared nostrils. The ears stand inside the ear guards' tubes. No forelock: the
 * crown plate covers where it would lie, and painted on the forehead it read as dark smudges in a bare view.
 */
import { CARVE } from '../field.js';
import { add, basisFrom, cross, dot, len, mul, norm, sub } from '../vec.js';
import type { M3, V3 } from '../vec.js';
import type { Beast, Into } from './beast.js';
import { ringAt, stations, v3 } from './rig.js';
import type { HorseRig } from './rig.js';
import type { Junctions } from './trunk.js';

/** The head loft's length, poll to muzzle, that the head's masses were placed for; a rig's head of another length scales them along it. */
const LENGTH = 0.68;

/**
 * The head's frame: the poll, the axis from the poll to the muzzle, the face's way forward, its right side (+Z on a head not turned), the
 * level way forward square to the side (the armour kit's `headward`, +X on a head not turned), and the head's length (the rig's loft's).
 */
export interface HeadFrame {
  readonly poll: V3;
  readonly axis: V3;
  readonly face: V3;
  readonly side: V3;
  readonly level: V3;
  readonly length: number;
  /** A point `s` metres down the head from the poll, `u` toward the face (negative: toward the jaw) and `w` to the right side. */
  readonly p: (s: number, u: number, w: number) => V3;
  /** A frame of masses: y along the head (turned by `tilt` radians toward the face), z to the face, x to the right. */
  readonly basis: (tilt?: number) => M3;
}

export function headFrame(rig: HorseRig): HeadFrame {
  const poll = v3(rig.lofts.poll);
  const axis = v3(rig.lofts.axis);
  const face = v3(rig.lofts.face);
  // The head's own side, so the head's masses turn with it when the rig turns the head (the Freyberg horse's looks 45° to its left).
  const side = norm(cross(axis, face));
  const level: V3 = [side[2], 0, -side[0]];
  const l = rig.lofts.head;
  const length = len(sub(v3(l.ring(1).c), v3(l.ring(0).c)));
  const k = length / LENGTH;
  return {
    poll,
    axis,
    face,
    side,
    level,
    length,
    // `s` is measured on a head of LENGTH and scaled to this one's.
    p: (s, u, w) => add(add(add(poll, mul(axis, s * k)), mul(face, u)), mul(side, w)),
    basis: (tilt = 0) => basisFrom(norm(add(mul(axis, Math.cos(tilt)), mul(face, Math.sin(tilt)))), norm(add(mul(face, Math.cos(tilt)), mul(axis, -Math.sin(tilt))))),
  };
}

/** The ear's root and its direction: the ear guard's own (bard.ts), from the poll up and back and a little out. */
export function earOf(h: HeadFrame, side: -1 | 1): { readonly root: V3; readonly dir: V3; readonly length: number } {
  // As the ear guard's (bard.ts): up and back from the poll and a little out, its offsets level and turned with the head.
  const root = add(add(h.poll, mul(h.axis, 0.03)), add(mul(h.level, -0.02), mul(h.side, side * 0.062)));
  const dir = norm(add(mul(h.axis, -0.12), add(mul(h.level, 0.02), mul(h.side, side * 0.018))));
  return { root, dir, length: 0.165 };
}

/** Where the eyes are along the head loft (38% of the way from the poll to the chin, as the Freyberg photographs DT271706 and 83733 put them:
 * at the armour kit's 30% the eye stood 7 cm too high at the comparison's camera), and round it from the face. */
export const EYE_T = 0.38;
export const EYE_A = 1.22;
/** How far the eye's long axis turns from the head's toward the face: the photographs' almond lies level with this head's carriage. */
const EYE_TURN = (60 * Math.PI) / 180;

/** The eye's frame. */
export interface Eye {
  /** 15 mm under the loft's surface at the eye (the face, 6 mm under the loft, is 9 mm over it); out of the head there. */
  readonly c: V3;
  readonly out: V3;
  /** The long axis toward the front corner (toward the muzzle and the face), and up toward the upper lid (the poll and the face). */
  readonly l: V3;
  readonly v: V3;
  /** A point `l` along the long axis, `v` up and `z` out from `c`. */
  readonly at: (l: number, v: number, z: number) => V3;
  /** The loft's point at (l, v) round the head's curve, `off` over the loft's surface. */
  readonly skin: (l: number, v: number, off: number) => V3;
  /** The face's height over `c` at (l, v): it falls away from the eye as the head curves, most toward the face. */
  readonly face: (l: number, v: number) => number;
}

export function eyeOf(rig: HorseRig, side: -1 | 1): Eye {
  const L = rig.lofts.head;
  const length = len(sub(v3(L.ring(1).c), v3(L.ring(0).c)));
  const s = ringAt(L, EYE_T, side * EYE_A, 0);
  const out = norm(sub(ringAt(L, EYE_T, side * EYE_A, 0.01), s));
  const d = 0.01;
  const along = sub(ringAt(L, EYE_T + d, side * EYE_A, 0), ringAt(L, EYE_T - d, side * EYE_A, 0));
  const round = sub(ringAt(L, EYE_T, side * (EYE_A - d), 0), ringAt(L, EYE_T, side * (EYE_A + d), 0));
  const rho = len(round) / (2 * d);
  const ea = norm(sub(along, mul(out, dot(along, out))));
  const r0 = sub(round, mul(out, dot(round, out)));
  const eu = norm(sub(r0, mul(ea, dot(r0, ea))));
  const cl = Math.cos(EYE_TURN);
  const sl = Math.sin(EYE_TURN);
  const l = add(mul(ea, cl), mul(eu, sl));
  const v = add(mul(ea, -sl), mul(eu, cl));
  const c = add(s, mul(out, -0.015));
  return {
    c,
    out,
    l,
    v,
    at: (a, b, z) => add(add(add(c, mul(l, a)), mul(v, b)), mul(out, z)),
    skin: (a, b, off) => ringAt(L, EYE_T + (a * cl - b * sl) / length, side * (EYE_A - (a * sl + b * cl) / rho), off),
    face: (a, b) => dot(sub(ringAt(L, EYE_T + (a * cl - b * sl) / length, side * (EYE_A - (a * sl + b * cl) / rho), -0.006), c), out),
  };
}

/** The two balls round the eye inside which the eye's socket wrap alone draws (but the eyeball), and which the head's tube cedes. */
export function eyeBalls(eye: Eye): { readonly c: V3; readonly r: number }[] {
  // Their edge stays 4 mm or more off the lids and the fold, and no farther toward the face than that: where the head curves away there the
  // head's coarse cells sag under the socket's edge, and where the edge crossed the fold's flank a crack showed the background.
  return [-0.017, 0.017].map((a) => ({ c: eye.at(a, 0.011, 0.009), r: 0.041 }));
}

export function head(b: Beast, rig: HorseRig, j: Junctions): void {
  const h = headFrame(rig);
  const L = rig.lofts.head;
  const H: Into[] = ['head', ['neck', j.throat, 0.12, 0.26]];
  const only: Into[] = ['head'];
  const B = h.basis();
  // A point at depth `off` under (negative) or over the loft's surface at (t, a).
  const at = (t: number, a: number, off: number): V3 => ringAt(L, t, a, off);
  // A frame lying on the loft's surface at (t, a): across it (round the head), along the head, and out of it.
  const skin = (t: number, a: number): M3 => basisFrom(h.axis, norm(sub(at(t, a, 0.01), at(t, a, 0))));
  // The nape: the crest carried on from 12% short of the neck loft's end to the poll's cap, so the crest runs into the poll. Between the
  // loft's end and the cap a notch stood open behind the ears, its sides square to every wrap's rays: a crescent of background from behind.
  const nl = rig.lofts.neck;
  b.own('neck');
  b.cone(['neck', 'head'], ringAt(nl, 0.88, 0, -0.047), h.p(0.01, -0.012, 0), [0.045, 0.035], [0.04, 0.024], v3(nl.ring(0.94).f), { k: 0.02 });
  b.own('head');
  // The skull and face: the armour's loft 6 mm inside itself, from the poll to the nostrils. It starts at the poll: begun 3 cm above it, its
  // flat end stood out behind the poll once the head turned, through the ear guards' feet.
  // The jaw's lower edge stands up to 3 cm further back than the loft's below the jowl, as the photographs' heavy jaw does.
  const jaw = (t: number): number => 0.03 * Math.max(0, 1 - ((t - 0.64) / 0.26) ** 2) ** 2;
  // Its first rings drawn in, so its flat end lies inside the poll's cap (with the forelock gone it showed on the poll's top as a flat patch).
  const end = (t: number): number => 0.025 * Math.max(0, 1 - t / 0.08) ** 2;
  b.loft(H, stations(L, 0, 0.97, 26, (t) => [0.006 + end(t), 0.006 + end(t), 0.006 - jaw(t) + end(t)]), 0, { k: 0.025 });
  // The poll's round cap over the loft's flat end, between the ears.
  b.ell(H, h.p(0.01, -0.012, 0), [0.07, 0.034, 0.06], B, { k: 0.008 });
  // The muzzle's end past the loft, the chin, the lower lip, and the upper lip under the nostrils: heavy and broad, as the photographs' is (15
  // to 16 cm across the end, the upper lip standing forward), and ending 0.63 m down the axis from the poll, the head's length (the lips had
  // reached 0.666).
  b.ell(only, h.p(0.62, 0, 0), [0.078, 0.058, 0.078], B, { k: 0.03 });
  b.ell(only, h.p(0.6, -0.1, 0), [0.046, 0.05, 0.04], h.basis(0.25), { k: 0.03 });
  b.ell(only, h.p(0.643, -0.07, 0), [0.05, 0.034, 0.04], B, { k: 0.03 });
  b.ell(only, h.p(0.655, 0.012, 0), [0.062, 0.025, 0.06], B, { k: 0.03 });
  // No carved line for the mouth: a groove 3 to 4 mm wide, finer than the rows, drew as pale spikes from 3 m; the lips' meeting makes the line.
  // The nostrils: each wing a raised fold flaring forward and out, the opening a shallow dish beside it, toward the muzzle's end. The muzzle's
  // rays fan from its end there, so nothing may overhang along them: a dish under the wing's edge folded its facets over (white shards).
  for (const sd of [-1, 1]) {
    const wing = h.p(0.635, 0.052, sd * 0.058);
    const tilt = basisFrom(norm(add(h.axis, mul(h.side, sd * 0.45))), h.face);
    b.ell(only, wing, [0.022, 0.042, 0.03], tilt, { k: 0.024 });
    b.ell(only, add(wing, add(mul(h.axis, 0.018), add(mul(h.side, sd * 0.022), mul(h.face, 0.006)))), [0.017, 0.022, 0.012], tilt, { op: CARVE, k: 0.02 });
  }
  for (const sd of [-1, 1] as const) {
    // The jowl: the round plate of the jaw's back under the chewing muscle, behind and below the eye on the side of the head (the Freyberg
    // horse's is a broad round mass 13 by 23 cm behind its cheek plate, facing the camera in 83733 and DT271706: at a = 2.45 it faced back,
    // past the turned head's outline); the jaw's lower edge running from it to the chin; the facial crest from under the eye forward.
    b.ell(only, at(0.5, sd * 2.0, -0.03), [0.09, 0.12, 0.05], skin(0.5, sd * 2.0), { k: 0.045 });
    // Its round back edge, toward the throat: the photographs' jowl reaches back to the throat strap, 7 cm past the side mass's outline at
    // the comparison's camera. Below t 0.42, so it stays off the mail at the upper throat.
    b.ell(only, at(0.56, sd * 2.42, -0.03), [0.07, 0.1, 0.05], skin(0.56, sd * 2.42), { k: 0.04 });
    b.cone(only, at(0.58, sd * 2.6, -0.014), at(0.88, sd * 2.8, -0.008), [0.014, 0.014], [0.01, 0.01], h.face, { k: 0.02 });
    b.cone(only, at(0.44, sd * 1.6, -0.008), at(0.64, sd * 1.72, -0.008), [0.012, 0.012], [0.007, 0.007], h.face, { k: 0.02 });
    // The eye (eyeOf), as the photographs' (DT271706, 83733): a large eyeball standing 9 mm out of the face, framed into an almond 7.6 cm by
    // 2 cm by a heavy upper lid and a thinner lower lid, with a fold rolling over the face above the upper lid and past its back corner; the
    // hollow toward the poll above. Each lid and the fold is a chain of cones along its line, on the eyeball or the face, meeting the eyeball
    // in a sharp crease; the socket's own wrap draws them (the head's rows, 2 cm apart, drew lids and eye as a lumpy rim).
    const eye = eyeOf(rig, sd);
    b.ell(only, at(EYE_T - 0.14, sd * 1.25, 0.008), [0.022, 0.032, 0.022], B, { op: CARVE, k: 0.03 });
    // The eyeball's height over the eye's point: its ends meet the face at the corners, 3.8 cm either way, where the face has fallen away by
    // up to 6 mm (an eyeball laid flat stood 6 mm proud of the face at its front corner); so it is shortened and tipped to the face's fall.
    const C = 0.042;
    const fF = eye.face(C, 0);
    const fB = eye.face(-C, 0);
    const tip = (fF - fB) / (2 * C);
    const q = Math.min(0.96, Math.max(0, ((fF + fB) / 2 + 0.008) / 0.028));
    const al = Math.min(0.066, Math.max(C + 0.001, C / Math.sqrt(1 - q * q)));
    const ballZ = (l: number, v: number): number => -0.008 + l * tip + 0.028 * Math.sqrt(Math.max(0, 1 - (v / 0.026) ** 2 - (l / al) ** 2));
    // The almond, 8.4 cm by 2.7 cm (the photographs' is about 10 by 3.3 at the comparison's camera, its upper lid highest toward the back).
    const x = (l: number): number => Math.max(-1, Math.min(1, (l + 0.002) / C));
    const upper = (l: number): number => 0.0145 * (1 - x(l) ** 2) ** 0.7 * (1 - 0.15 * x(l));
    const lower = (l: number): number => -0.0125 * (1 - x(l) ** 2) ** 0.7 * (1 + 0.1 * x(l));
    const chain = (ls: readonly number[], point: (l: number) => V3, r: (l: number) => readonly [number, number]): void => {
      for (let i = 0; i + 1 < ls.length; i++) {
        const l0 = ls[i] ?? 0;
        const l1 = ls[i + 1] ?? 0;
        b.cone(only, point(l0), point(l1), r(l0), r(l1), eye.out, { k: 0.004 });
      }
    };
    const w = (l: number): number => Math.max(0, 1 - ((l + 0.002) / 0.046) ** 2);
    const ls = [-0.044, -0.03, -0.015, 0, 0.015, 0.03, 0.04];
    // Each lid's section is wider than it is high and sunk into the eyeball, so it rides over the eyeball's edge and slopes down to the face
    // without an overhang (a round section stood out over the face, and the socket's rays folded under it).
    const ru = (l: number): number => 0.006 * w(l) + 0.0018;
    const top = (l: number, v: number): number => Math.max(ballZ(l, v), eye.face(l, v));
    chain(ls, (l) => eye.at(l, upper(l) + 0.65 * ru(l), top(l, upper(l)) - 0.0035 * w(l)), (l) => [ru(l), 0.0062 * w(l) + 0.0014]);
    const rl = (l: number): number => 0.0045 * w(l) + 0.0014;
    chain(ls, (l) => eye.at(l, lower(l) - 0.65 * rl(l), top(l, lower(l)) - 0.003 * w(l)), (l) => [rl(l), 0.0042 * w(l) + 0.0012]);
    const rf = (l: number): number => 0.0045 * Math.max(0, 1 - ((l + 0.012) / 0.046) ** 2) + 0.0014;
    chain([-0.05, -0.028, -0.006, 0.016, 0.028], (l) => eye.skin(l, upper(l) + 1.65 * ru(l) + 0.006, -0.0062), (l) => [1.2 * rf(l), rf(l)]);
    b.own(sd < 0 ? 'eyeL' : 'eyeR');
    b.ell(only, eye.at(0, 0, -0.008), [0.026, al, 0.028], basisFrom(norm(add(eye.l, mul(eye.out, tip))), norm(sub(eye.out, mul(eye.l, tip)))), { k: 0.003 });
    b.own('head');
  }
  // The channel between the jaw's branches, from the throat to the chin, carved after the jowls so they stay apart across it.
  b.cone(only, at(0.16, Math.PI, 0.012), at(0.78, Math.PI, 0.004), [0.045, 0.04], [0.022, 0.016], h.face, { op: CARVE, k: 0.03 });
  // The ears: sturdy leaves from the poll up the guard's axis, widest (48 by 34 mm) where the guard's plate ends 9 cm up and tapering to a blunt
  // tip, the front only gently hollowed (a hollow 11 mm deep left a shell the ear's rays cut into shards). Inside the guard every section is 4
  // mm or more under the guard's tube, and the cones meet with small k (a smooth union swells by k/4 where surfaces are flush).
  for (const sd of [-1, 1] as const) {
    b.own(sd < 0 ? 'earL' : 'earR');
    const e = earOf(h, sd);
    const tip = add(e.root, mul(e.dir, e.length));
    const front = norm(sub(add(h.face, mul(h.side, sd * 0.35)), mul(e.dir, 0.2)));
    const up = (u: number): V3 => add(e.root, mul(e.dir, u));
    // Narrow at the root, as an ear is: a root as wide as the ear's middle stood out of the poll's sides under it, which the head's rays,
    // passing under the ear, drew as a pale wedge.
    b.cone(only, up(0), up(0.075), [0.016, 0.013], [0.024, 0.017], front, { k: 0.012 });
    b.cone(only, up(0.075), up(0.125), [0.024, 0.017], [0.02, 0.014], front, { k: 0.01 });
    b.cone(only, up(0.125), tip, [0.02, 0.014], [0.006, 0.005], front, { k: 0.01 });
    b.ell(only, add(up(0.11), mul(front, 0.018)), [0.011, 0.04, 0.006], basisFrom(e.dir, front), { op: CARVE, k: 0.008 });
  }
}
