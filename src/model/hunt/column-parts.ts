/**
 * The columns of the front: the great order's eight, with the pilasters behind them, the two beside the doors, which a visitor passes within reach, and
 * those behind the side banners, which are seen from the rooms inside those arches.
 * The round ends under the fillet show best from the landing (exterior-images.md #4). Four fine joints run round the shaft at different heights
 * on neighbouring columns (exterior-images.md #84). The finish marks those joints across the flutes.
 * Evidence: Schneider 2019 (front-axis, zoomed): 24 flutes with round ends, whose heads are dark and fade out over 0.4 m. Epicgenius 2023 (frame 31, square on, 236 px
 * a metre): the great order's ring at Y 16.67, a round 0.12 m high that stands 0.1 m out over a fillet of 0.045 m, the flutes' heads 2 cm under it, and the
 * capital 1.36 m high on it (./capitals.ts). The Attic bases and the Ionic capitals keep the proportions of src/model/lib/column.ts, whose Ionic capital serves
 * here, as do the pilasters' bases and shafts of src/model/lib/pilaster.ts.
 * Every shaft is one unbroken surface from its foot to its ring, with the round's own normals between the flutes.
 */
import * as THREE from 'three';

import { spiral } from '../lib/acanthus.js';
import { cached } from '../lib/cache.js';
import { CORINTHIAN_HEIGHT } from '../lib/capital-corinthian.js';
import { capitalInto } from '../lib/column.js';
import { MeshBuilder, pilasterParts, ProfilePen } from '../lib/index.js';
import { shaftEnds, shaftRadius, type ShaftSpec } from '../lib/shaft.js';
import { against } from '../lib/shown.js';
import { latheInto } from '../lib/sweep.js';
import { CAPITAL_H, flatCapitalInto, greatCapitalInto } from './capitals.js';
import { CarvedBuilder, studInto } from './carve.js';
import { shelter } from './hollow.js';
import { stemInto, type Vec2 } from './relief.js';

const Y = new THREE.Vector3(0, 1, 0);
const v3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

// --- Shaft and base -----------------------------------------------------------------------------

/** How finely a shaft is cut: facets across a flute, the steps of a flute's round end, rings between the ends, and facets round between two flutes. */
interface Cut {
  readonly across: number;
  readonly ends: readonly number[];
  /** Where between the flutes' two ends, as shares of the way up. */
  readonly rings: readonly number[];
  readonly ribs: 1 | 2;
  /** Steps over the ring's half round. */
  readonly roll: number;
  /** Which flutes are cut, numbered from +Z toward +X; all of them if not given. Where none is, the shaft stays round, in facets two flutes wide. */
  readonly fluted?: (k: number) => boolean;
  /** What widens over the shaft's head, up from its top, in one surface with it. */
  readonly crown?: readonly Ring[];
  /** The great order's ring: the flutes run up to its fillet, and their heads stay dirty where the capital keeps the rain off them. */
  readonly bold?: boolean;
}
const FLUTES = 24;
const PITCH = (2 * Math.PI) / FLUTES;
/** The share of each flute's pitch left as a flat fillet, and a flute's depth over half its width. */
const FILLET = 0.22;
const FLUTE_DEPTH = 0.85;
/**
 * How a great flute takes the light: how far its sides lean from facing straight out, in radians, held nearly to its middle. In the sun one edge throws a shade
 * across nearly half of it (Alomía Díaz 2016, from the steps), which is finer than the sun's shadow maps draw; leaning so, that half is dark by itself, and from the
 * avenue it stays a soft stripe where the true round would draw a hair.
 */
const LEAN = { most: 1.15, hold: 0.46 } as const;

/** A ring of a plain round part: radius, height, and the way it faces there (out, up). */
type Ring = readonly [r: number, y: number, out: number, up: number];

/** Joins rings into a round surface on the angles `turns`; two rings at one place are an arris. */
function ringsInto(b: CarvedBuilder, turns: readonly number[], rings: readonly Ring[]): void {
  const ids = rings.map(([r, y, out, up]) => turns.map((a) => b.vertex(r * Math.sin(a), y, r * Math.cos(a), out * Math.sin(a), up, out * Math.cos(a))));
  for (let j = 0; j + 1 < rings.length; j++) {
    const [low, high] = [rings[j] ?? [0, 0, 0, 0], rings[j + 1] ?? [0, 0, 0, 0]];
    if (low[0] === high[0] && low[1] === high[1]) continue;
    for (let i = 0; i < turns.length; i++) {
      const next = (i + 1) % turns.length;
      b.quad(ids[j]?.[i] ?? 0, ids[j]?.[next] ?? 0, ids[j + 1]?.[next] ?? 0, ids[j + 1]?.[i] ?? 0);
    }
  }
}

/** A flat round end at height `y`, facing up or down. */
function discInto(b: CarvedBuilder, turns: readonly number[], r: number, y: number, up: boolean): void {
  const loop = turns.map((a) => v3(r * Math.sin(a), y, r * Math.cos(a)));
  b.polygon(up ? loop : loop.reverse());
}

/** The rings of a half round between two heights, `bulge` out from the radius `r`; a hollow where `bulge` is less than 0. */
function rollRings(r: number, y0: number, y1: number, bulge: number, steps: number): Ring[] {
  const half = (y1 - y0) / 2;
  return Array.from({ length: steps + 1 }, (_, k): Ring => {
    const a = (Math.PI * k) / steps - Math.PI / 2;
    return [r + bulge * Math.cos(a), y0 + half * (1 + Math.sin(a)), Math.cos(a) / Math.abs(bulge), (Math.sign(bulge) * Math.sin(a)) / half];
  });
}

/** The great order's ring, metres: the height of its round and how far that stands out; the height of the fillet under it, how far that does, and how far under the fillet the flutes end. */
const RING = { round: 0.115, bulge: 0.095, fillet: 0.045, lift: 0.045, gap: 0.045 } as const;

/** A fluted shaft standing on y = `y0`: an apophyge at its foot, flutes with round ends, and the ring at its head. */
function shaftInto(b: CarvedBuilder, spec: ShaftSpec, y0: number, cut: Cut): void {
  const [D, H] = [spec.diameter, spec.height];
  const lib = shaftEnds(spec);
  const ends = cut.bold === true ? { foot: lib.foot, neck: RING.fillet, astragal: RING.round } : lib;
  const [r0, r1] = [shaftRadius(spec, 0), shaftRadius(spec, H)];
  const half = (PITCH * (1 - FILLET)) / 2;
  const reach = r0 * half;
  const start = ends.foot + 0.04 * D;
  const neck = H - ends.astragal - ends.neck;
  const stop = neck - (cut.bold === true ? RING.gap : 0.03 * D);
  const isCut = (k: number): boolean => cut.fluted?.(k % FLUTES) ?? true;
  // Each flute with the one after it; of those left round, every second gives an angle.
  const kept = Array.from({ length: FLUTES }, (_, k) => k).filter((k) => isCut(k) || k % 2 === 0);
  const sectors = kept.map((k, i) => ({ k, next: kept[i + 1] ?? (kept[0] ?? 0) + FLUTES, ribs: isCut(k) ? cut.ribs : 1 }));
  const turns = sectors.flatMap(({ k, next, ribs }) => Array.from({ length: ribs }, (_, i) => (k + ((next - k) * i) / ribs) * PITCH));
  // The foot: a fillet, then a hollow that sweeps up into the shaft.
  const [lip, toe] = [0.055 * D, 0.02 * D];
  const curl = (deg: number): Ring => {
    const [s, c] = [Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180)];
    return [r0 + lip * (1 - s), y0 + toe + (ends.foot - toe) * (1 - c), (ends.foot - toe) * s, lip * c];
  };
  b.soot = (_x, y) => (y < y0 + ends.foot * 0.8 ? 0.14 : 0.03);
  ringsInto(b, turns, [[r0 + lip, y0, 1, 0], [r0 + lip, y0 + toe, 1, 0], ...(cut.crown === undefined ? [0, 30, 60, 90] : [0, 45, 90]).map(curl), [r0, y0 + start, 1, 0]]);
  discInto(b, turns, r0 + lip, y0, false);
  // The flutes, and the fillets between them.
  const levels: { y: number; q: number; tilt: number }[] = [
    ...cut.ends.map((q) => ({ y: start + q * reach, q, tilt: 1 - q })),
    ...cut.rings.map((share) => ({ y: start + reach + (stop - start - 2 * reach) * share, q: 1, tilt: 0 })),
    ...[...cut.ends].reverse().map((q) => ({ y: stop - q * reach, q, tilt: q - 1 })),
  ];
  const rows = levels.map(({ y, q, tilt }) => {
    const r = shaftRadius(spec, y);
    const e = Math.sqrt(Math.max(0, 1 - (1 - q) * (1 - q)));
    // Dirt settles in a flute's round foot, and hangs in its head, out of the rain: under a great capital it fades out over an arm's length.
    const low = y < start + reach;
    const held = cut.bold === true && !low && y > stop - reach - 0.01 ? 0.62 - 0.5 * q : low || q < 1 ? (tilt > 0 ? 0.22 : 0.16) : cut.bold === true ? 0.06 : 0.05;
    return { y: y0 + y, r, e, tilt, held, deep: reach * FLUTE_DEPTH * e * (r / r0) };
  });
  const flute = Array.from({ length: cut.across + 1 }, (_, i) => (Math.PI * i) / cut.across);
  const joints = b.joints;
  if (cut.bold === true) b.joints = 'drums';
  for (const { k, next, ribs } of sectors) {
    const [middle, after] = [k * PITCH, next * PITCH];
    const hollow = !isCut(k) ? [] : rows.map(({ y, r, e, tilt, held, deep }) => flute.map((phi) => {
      const a = middle - half * e * Math.cos(phi);
      const q = r - deep * Math.sin(phi);
      const lean = cut.bold === true ? LEAN.most * Math.sign(Math.PI / 2 - phi) * Math.abs(Math.cos(phi)) ** LEAN.hold : Math.PI / 2 - phi;
      const [side, out] = [Math.sin(lean) * e, Math.cos(lean) * e + 1e-6];
      b.soot = held * Math.sin(phi);
      return b.vertex(q * Math.sin(a), y, q * Math.cos(a), out * Math.sin(a) + side * Math.cos(a), tilt, out * Math.cos(a) - side * Math.sin(a));
    }));
    b.soot = 0.03;
    const flat = rows.map(({ y, r, e }) => Array.from({ length: ribs + 1 }, (_, i) => {
      const from = isCut(k) ? middle + half * e : middle;
      const to = isCut(next) ? after - half * e : after;
      const a = from + ((to - from) * i) / ribs;
      return b.vertex(r * Math.sin(a), y, r * Math.cos(a), Math.sin(a), 0, Math.cos(a));
    }));
    for (const patch of [hollow, flat]) {
      for (let j = 0; j + 1 < patch.length; j++) {
        const [low, high] = [patch[j] ?? [], patch[j + 1] ?? []];
        for (let i = 0; i + 1 < low.length; i++) b.quad(low[i] ?? 0, low[i + 1] ?? 0, high[i + 1] ?? 0, high[i] ?? 0);
      }
    }
  }
  b.joints = joints;
  // The head: a small fillet under a half round.
  const [bold, middle] = [0.05 * D, neck + ends.neck + ends.astragal / 2];
  if (cut.crown !== undefined) {
    const over = cut.crown.map(([r, y, out, up]): Ring => [r, y0 + H + y, out, up]);
    const [r = r1, y = y0 + H] = over.at(-1) ?? [];
    ringsInto(b, turns, [[shaftRadius(spec, stop), y0 + stop, 1, 0], [r1, y0 + neck + ends.neck, 1, 0], ...rollRings(r1, y0 + neck + ends.neck, y0 + H, bold, cut.roll), ...over]);
    discInto(b, turns, r, y, true);
    return;
  }
  if (cut.bold === true) {
    // The shaft curves out to the fillet, pale from below; the round over it is brown, most under it (PerpetualTraveler 2022, from the landing).
    const [y1, y2] = [y0 + neck, y0 + neck + RING.fillet];
    const out = r1 + RING.bulge - RING.round / 2;
    b.soot = (_x, y) => (y < y1 + 1e-6 ? 0.14 : y < y2 - 1e-6 ? 0.08 : y < y2 + 0.2 * RING.round ? 0.55 : y > y0 + H - 0.01 ? 0.25 : y < y2 + 0.6 * RING.round ? 0.16 : 0.06);
    ringsInto(b, turns, [[shaftRadius(spec, stop), y0 + stop, 1, 0], [r1 + 0.005, y1 - 0.02, 0.9, -0.4], [r1 + RING.lift, y1, 0.3, -1], [r1 + RING.lift, y1 + 1e-3, 1, 0], [r1 + RING.lift, y2, 1, 0], ...rollRings(out, y2, y0 + H, RING.round / 2, cut.roll)]);
    discInto(b, turns, out, y0 + H, true);
    return;
  }
  const roll = Array.from({ length: cut.roll + 1 }, (_, k): Ring => {
    const a = (k / cut.roll - 0.5) * Math.PI;
    return [r1 + bold * Math.cos(a), y0 + middle + (ends.astragal / 2) * Math.sin(a), Math.cos(a) / bold, Math.sin(a) / (ends.astragal / 2)];
  });
  b.soot = (_x, y) => (y > y0 + middle + 0.3 * ends.astragal ? 0.4 : 0.08);
  const lift = 0.014 * D;
  ringsInto(b, turns, [[shaftRadius(spec, stop), y0 + stop, 1, 0], [r1, y0 + neck, 1, 0], [r1, y0 + neck, 0, -1], [r1 + lift, y0 + neck, 0, -1], [r1 + lift, y0 + neck, 1, 0], [r1 + lift, y0 + neck + ends.neck, 1, 0], ...roll]);
  discInto(b, turns, r1, y0 + H, true);
}

/** Profiles turn at most 45 degrees between two strips of a roll or a hollow: under this they are shaded as one round. */
const ROLL_CREASE = 50;

/**
 * An Attic base for a shaft of diameter `D`, half of it high: a square plinth, two rolls and the hollow between, which is cut in under the upper roll and is
 * black in every photograph. Closely cut, since it stands at the eye's height.
 */
function atticInto(b: CarvedBuilder, D: number, segments: number): void {
  const half = 0.75 * D;
  b.soot = (_x, y) => (y > 0.16 * D ? 0.25 : 0.05);
  b.box([-half, 0, -half], [half, D / 6, half]);
  const pen = new ProfilePen(0, D / 6).to(0.69 * D, D / 6).half(0, 0.125 * D, 0.06 * D, 5).to(0.665 * D, 0.2917 * D).to(0.665 * D, 0.3125 * D).to(0.645 * D, 0.3125 * D)
    .half(-0.025 * D, 0.0833 * D, -0.055 * D, 4).to(0.645 * D, 0.3958 * D).to(0.645 * D, 0.4167 * D).to(0.61 * D, 0.4167 * D).half(0, 0.0833 * D, 0.05 * D, 4).to(0, 0.5 * D);
  const profile = pen.close();
  // The rolls' tops hold a little dirt; their faces are washed.
  b.soot = (_x, y) => (y > 0.314 * D && y < 0.394 * D ? 0.6 : y > 0.26 * D && y < 0.3 * D ? 0.2 : 0.03);
  b.section = shelter(profile, { reach: 0.14 * D, spare: 0.12, gain: 2.2 });
  latheInto(b, profile, { segments, profileCreaseDeg: ROLL_CREASE });
  b.section = undefined;
}

// --- The great order ----------------------------------------------------------------------------

/** A great column, `D` across at its foot, in one piece: base, shaft and capital, `height` in all. Origin at the middle of its plinth's foot. */
export function greatColumn(D: number, upper: number, height: number): THREE.BufferGeometry {
  return cached('hunt-great-column', { D, upper, height }, () => {
    const b = new CarvedBuilder();
    b.joints = 'none';
    atticInto(b, D, 40);
    const shaft = height - D / 2 - CAPITAL_H;
    // The quarters at the two ends of a flute turn 45 degrees at a time. Keep the ring just below the top where the soot fades.
    shaftInto(b, { diameter: D, height: shaft, taper: upper / D, fluted: true, flutes: FLUTES, detail: 'medium' }, D / 2, { across: 3, ends: [0, 1 - Math.SQRT1_2, 1], rings: [0.55, 0.965], ribs: 1, roll: 4, bold: true });
    const mark = b.vertexCount;
    greatCapitalInto(b);
    b.transform(mark, new THREE.Matrix4().makeTranslation(0, height - CAPITAL_H, 0));
    // Keep the column whole. The eight instances share these vertices and the cuts in the leaves depend on their UV coordinates.
    return b.build();
  });
}

/** The pilaster behind each great column, in one piece, its capital dirty where the column's own shelters it. Origin at its foot on the wall's face. */
export function greatPilaster(width: number, height: number, projection: number): THREE.BufferGeometry {
  return cached('hunt-great-pilaster', { width, height, projection }, () => {
    const b = new CarvedBuilder();
    b.joints = 'none';
    // The library's base and shaft, ended where the column's own ring stands; its capital is higher than the front's.
    const parts = pilasterParts({ width, height: height + (CORINTHIAN_HEIGHT * width - CAPITAL_H), projection, detail: 'low' });
    b.soot = 0.04;
    if (parts.base !== undefined) b.append(parts.base);
    // The base's moulding goes round a hollow: filled, so no darkness stands in it.
    b.box([-width / 2 + 0.004, width / 6, 0], [width / 2 - 0.004, width / 2, projection - 0.004], ['-z']);
    b.append(parts.shaft);
    [b.grime, b.under] = [0.12, 0.5];
    const mark = b.vertexCount;
    flatCapitalInto(b, width / 2, projection);
    b.transform(mark, new THREE.Matrix4().makeTranslation(0, height - CAPITAL_H, 0));
    return against(b.build(), ['-z', 0]);
  });
}

// --- The screens' columns -----------------------------------------------------------------------

/** An Ionic column beside the entrance's doors, in one piece, cut finely enough for a visitor at arm's length but for the three flutes that touch the pier behind it. */
export function doorColumn(D: number, height: number): THREE.BufferGeometry {
  return cached('hunt-door-column', { D, height }, () => {
    const b = new CarvedBuilder();
    b.joints = 'none';
    // Only the capital comes from the library. The shaft and base are cut here to match the great order.
    const capital = new MeshBuilder();
    capitalInto(capital, 'ionic', D * (5 / 6), D, 'medium', height - 0.36 * D);
    atticInto(b, D, 56);
    const fluted = (k: number): boolean => Math.abs(k - FLUTES / 2) > 1;
    shaftInto(b, { diameter: D, height: height - 0.86 * D, taper: 5 / 6, fluted: true, flutes: FLUTES, detail: 'medium' }, D / 2, { across: 4, ends: [0, 0.12, 0.4, 1], rings: [0.3, 0.65], ribs: 2, roll: 4, fluted });
    b.soot = (x, y, z) => (y < height - 0.1 * D && Math.hypot(x, z) < 0.47 * D ? 0.3 : 0.08);
    b.append(capital);
    // The scrolls' and their eyes' flat backs lie in the rolls between them, up to where they rise over the rolls' tops; the abacus's back is on the pier.
    const rolls = [0, height - 0.25 * D] as const;
    // Keep the rest whole. Visitors can pass within a hand's breadth, and thinning the pair saves only 2,268 triangles.
    return against(b.build(), ['-z', 0.297 * D, undefined, rolls], ['+z', -0.297 * D, undefined, rolls], ['-z', 0.291 * D], ['+z', -0.291 * D], ['-z', -0.56 * D]);
  });
}

/** Angles round a base that is seen from +Z: close together there, wide apart behind. */
const FACING = [...Array.from({ length: 11 }, (_, k) => (k - 5) * 18), 126, 162, 198, 234].map((deg) => (deg * Math.PI) / 180);
/** The band wound into a volute, from side to side over its ridge. */
const COIL: readonly Vec2[] = [[1, -0.2], [0, 0.9], [-1, -0.2]];

/**
 * A column behind a side banner, for the rooms inside the arch that look out past it: base, flutes and Ionic scrolls are carved toward +Z, which stands to the
 * hall, and the back is round and plain, since the cloth hides it from the avenue. Its measures are the door columns'.
 */
export function hallColumn(D: number, height: number): THREE.BufferGeometry {
  return cached('hunt-hall-column', { D, height }, () => {
    const b = new CarvedBuilder();
    b.joints = 'none';
    const half = 0.75 * D;
    b.box([-half, 0, -half], [half, D / 6, half]);
    ringsInto(b, FACING, [
      ...rollRings(0.69 * D, D / 6, 0.2917 * D, 0.06 * D, 4), [0.64 * D, 0.2917 * D, 0, 1],
      ...rollRings(0.64 * D, 0.2917 * D, 0.3958 * D, -0.04 * D, 3), [0.64 * D, 0.3958 * D, 1, 0], [0.64 * D, 0.4167 * D, 1, 0],
      [0.64 * D, 0.4167 * D, 0, 1], [0.61 * D, 0.4167 * D, 0, 1], ...rollRings(0.61 * D, 0.4167 * D, 0.5 * D, 0.05 * D, 3),
    ]);
    discInto(b, FACING, 0.69 * D, D / 6, false);
    discInto(b, FACING, 0.61 * D, D / 2, true);
    // The capital's round, an ovolo, grows out of the shaft's head.
    const [neck, foot] = [(5 / 12) * D, height - 0.36 * D];
    const crown = [0, 30, 60, 90].map((deg): Ring => {
      const [q, c] = [Math.sin((deg * Math.PI) / 180), Math.cos((deg * Math.PI) / 180)];
      return [neck + 0.1 * D * q, 0.14 * D * (1 - c), q / 0.1, -c / 0.14];
    });
    const fluted = (k: number): boolean => k <= 6 || k >= FLUTES - 6;
    shaftInto(b, { diameter: D, height: foot - D / 2, taper: 5 / 6, fluted: true, flutes: FLUTES, detail: 'medium' }, D / 2, { across: 3, ends: [0, 0.4, 1], rings: [0.3], ribs: 1, roll: 3, fluted, crown });
    const mark = b.vertexCount;
    for (const a of [-0.5, 0, 0.5]) {
      const out = v3(Math.sin(a), 0, Math.cos(a));
      studInto(b, out.clone().multiplyScalar(0.49 * D).setY(0.075 * D), v3(Math.cos(a), 0, -Math.sin(a)), Y, 0.075 * D, 0.07 * D, 0.035 * D, 6, { sink: 0.02 * D, backShows: true });
    }
    b.box([-0.43 * D, 0.12 * D, -0.28 * D], [0.43 * D, 0.27 * D, 0.28 * D]);
    for (const s of [-1, 1] as const) {
      const roll = b.vertexCount;
      latheInto(b, new ProfilePen(0, -0.3 * D).to(0.196 * D, -0.3 * D).to(0.165 * D, 0).to(0.196 * D, 0.3 * D).to(0, 0.3 * D).close(), { segments: 12, profileCreaseDeg: 40, start: Math.PI / 12 });
      b.transform(roll, new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(s * 0.43 * D, 0.02 * D, 0));
      // One band runs over the cushion from scroll to scroll and winds inward twice, to the eye.
      const wound = spiral(s * 0.43 * D, 0.02 * D, 0.178 * D, 0.05 * D, Math.PI / 2, 2, 20, s > 0);
      stemInto(b, [[0, 0.198 * D] as const, ...wound].map(([x, y]) => v3(x, y, 0.303 * D)), (k) => (0.027 - 0.0006 * k) * D, COIL);
      studInto(b, v3(s * 0.43 * D, 0.02 * D, 0.303 * D), v3(1, 0, 0), Y, 0.042 * D, 0.042 * D, 0.024 * D, 8, { sink: 0.006 * D, turn: Math.PI / 8 });
    }
    b.box([-0.54 * D, 0.27 * D, -0.54 * D], [0.54 * D, 0.31 * D, 0.54 * D]);
    b.box([-0.56 * D, 0.31 * D, -0.56 * D], [0.56 * D, 0.36 * D, 0.56 * D]);
    b.transform(mark, new THREE.Matrix4().makeTranslation(0, foot, 0));
    // The banner's cloth is close behind the scrolls' plain ends, and the eyes' backs are in the rolls.
    const scrolls = [foot, height] as const;
    return against(b.build(), ['-z', -0.3 * D, undefined, scrolls], ['-z', 0.297 * D, undefined, scrolls]);
  });
}
