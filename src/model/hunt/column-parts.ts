/**
 * The columns of the front: the great order's eight, with the pilasters behind them, the two beside the doors, which a visitor passes within reach, and
 * those behind the side banners, which are seen from the rooms inside those arches.
 * Evidence: Schneider 2019 (front-axis, zoomed): 24 flutes with round ends, a bold astragal at Y 16.5 and a capital 1.53 m high over it, its two rows of
 * eight leaves tipped at 0.52 and 0.69 m, volutes 0.3 m across at its corners, an abacus with hollow sides and a flower on each; dirt lies deep between
 * the leaves. The Attic bases and the Ionic capitals keep the proportions of src/model/lib/column.ts, whose Ionic capital serves here, as do the pilasters'
 * bases and shafts of src/model/lib/pilaster.ts.
 * Every shaft is one unbroken surface from its foot to its astragal, with the round's own normals between the flutes.
 */
import * as THREE from 'three';

import { spiral } from '../lib/acanthus.js';
import { cached } from '../lib/cache.js';
import { CORINTHIAN_HEIGHT } from '../lib/capital-corinthian.js';
import { columnParts, pilasterParts, ProfilePen } from '../lib/index.js';
import { shaftEnds, shaftRadius, type ShaftSpec } from '../lib/shaft.js';
import { against, seenAt } from '../lib/shown.js';
import { latheInto } from '../lib/sweep.js';
import { CarvedBuilder, studInto } from './carve.js';
import { carvedGridInto, stemInto, STRANDS, voluteInto, type Vec2 } from './relief.js';

const Y = new THREE.Vector3(0, 1, 0);
const v3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

// --- Shaft and base -----------------------------------------------------------------------------

/** How finely a shaft is cut: facets across a flute, the steps of a flute's round end, rings between the ends, and facets round between two flutes. */
interface Cut {
  readonly across: number;
  readonly ends: readonly number[];
  readonly rings: number;
  readonly ribs: 1 | 2;
  /** Steps over the astragal's half round. */
  readonly roll: number;
  /** Which flutes are cut, numbered from +Z toward +X; all of them if not given. Where none is, the shaft stays round, in facets two flutes wide. */
  readonly fluted?: (k: number) => boolean;
  /** What widens over the shaft's head, up from its top, in one surface with it. */
  readonly crown?: readonly Ring[];
}
const FLUTES = 24;
const PITCH = (2 * Math.PI) / FLUTES;
/** The share of each flute's pitch left as a flat fillet, and a flute's depth over half its width. */
const FILLET = 0.22;
const FLUTE_DEPTH = 0.85;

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

/** A fluted shaft standing on y = `y0`: an apophyge at its foot, flutes with round ends, and the astragal at its head. */
function shaftInto(b: CarvedBuilder, spec: ShaftSpec, y0: number, cut: Cut): void {
  const [D, H] = [spec.diameter, spec.height];
  const ends = shaftEnds(spec);
  const [r0, r1] = [shaftRadius(spec, 0), shaftRadius(spec, H)];
  const half = (PITCH * (1 - FILLET)) / 2;
  const reach = r0 * half;
  const start = ends.foot + 0.04 * D;
  const neck = H - ends.astragal - ends.neck;
  const stop = neck - 0.03 * D;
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
    ...Array.from({ length: cut.rings }, (_, k) => ({ y: start + reach + (stop - start - 2 * reach) * (0.3 + (0.7 * k) / cut.rings), q: 1, tilt: 0 })),
    ...[...cut.ends].reverse().map((q) => ({ y: stop - q * reach, q, tilt: q - 1 })),
  ];
  const rows = levels.map(({ y, q, tilt }) => {
    const r = shaftRadius(spec, y);
    const e = Math.sqrt(Math.max(0, 1 - (1 - q) * (1 - q)));
    // Dirt settles in a flute's round foot, and hangs in its head, out of the rain.
    const held = q < 1 || y < start + reach ? (tilt > 0 ? 0.22 : 0.16) : 0.05;
    return { y: y0 + y, r, e, tilt, held, deep: reach * FLUTE_DEPTH * e * (r / r0) };
  });
  const flute = Array.from({ length: cut.across + 1 }, (_, i) => (Math.PI * i) / cut.across);
  for (const { k, next, ribs } of sectors) {
    const [middle, after] = [k * PITCH, next * PITCH];
    const hollow = !isCut(k) ? [] : rows.map(({ y, r, e, tilt, held, deep }) => flute.map((phi) => {
      const a = middle - half * e * Math.cos(phi);
      const q = r - deep * Math.sin(phi);
      const [side, out] = [Math.cos(phi) * e, Math.sin(phi) * e + 1e-6];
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
  // The head: a small fillet under a half round.
  const [bold, middle] = [0.05 * D, neck + ends.neck + ends.astragal / 2];
  if (cut.crown !== undefined) {
    const over = cut.crown.map(([r, y, out, up]): Ring => [r, y0 + H + y, out, up]);
    const [r = r1, y = y0 + H] = over.at(-1) ?? [];
    ringsInto(b, turns, [[shaftRadius(spec, stop), y0 + stop, 1, 0], [r1, y0 + neck + ends.neck, 1, 0], ...rollRings(r1, y0 + neck + ends.neck, y0 + H, bold, cut.roll), ...over]);
    discInto(b, turns, r, y, true);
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

/** An Attic base for a shaft of diameter `D`, half of it high: a square plinth, two rolls and the hollow between. Closely cut, since it stands at the eye's height. */
function atticInto(b: CarvedBuilder, D: number, segments: number): void {
  const half = 0.75 * D;
  b.soot = (_x, y) => (y > 0.16 * D ? 0.25 : 0.05);
  b.box([-half, 0, -half], [half, D / 6, half]);
  const pen = new ProfilePen(0, D / 6).to(0.69 * D, D / 6).half(0, 0.125 * D, 0.06 * D, 5).to(0.66 * D, 0.2917 * D).to(0.66 * D, 0.3125 * D)
    .half(-0.02 * D, 0.0833 * D, -0.045 * D, 4).to(0.64 * D, 0.4167 * D).to(0.61 * D, 0.4167 * D).half(0, 0.0833 * D, 0.05 * D, 4).to(0, 0.5 * D);
  // The hollow holds dirt, and the rolls' tops a little; their faces are washed.
  b.soot = (_x, y) => (y > 0.3 * D && y < 0.41 * D ? 0.4 : y > 0.26 * D && y < 0.3 * D ? 0.25 : 0.06);
  latheInto(b, pen.close(), { segments, profileCreaseDeg: ROLL_CREASE });
}

// --- The great order ----------------------------------------------------------------------------

/** A leaf's section from side to side over its ribbed face, then back behind it: shares of its half-width and depth. */
const LEAF: readonly Vec2[] = [[1, 0], [0.64, 0.75], [0.3, 0.1], [0, 1], [-0.3, 0.1], [-0.64, 0.75], [-1, 0], [-0.45, -0.55], [0.45, -0.55]];
/** Stations up a leaf and over its curling tip: out from the axis, up from the astragal, half its width, its ribs' depth. */
type Leaf = readonly (readonly [r: number, y: number, w: number, d: number])[];
const LOWER: Leaf = [[0.655, 0, 0.235, 0.045], [0.68, 0.2, 0.25, 0.06], [0.705, 0.36, 0.225, 0.06], [0.775, 0.495, 0.215, 0.05], [0.86, 0.53, 0.15, 0.05], [0.9, 0.465, 0.115, 0.045], [0.865, 0.41, 0.04, 0.03]];
const UPPER: Leaf = [[0.65, 0.28, 0.2, 0.025], [0.7, 0.46, 0.235, 0.06], [0.735, 0.58, 0.215, 0.055], [0.815, 0.685, 0.2, 0.05], [0.905, 0.7, 0.14, 0.05], [0.94, 0.635, 0.105, 0.045], [0.9, 0.575, 0.04, 0.03]];

/** One acanthus leaf that faces the angle `turn`, from +Z toward +X, on a bell whose axis stands at (x, z); `section` is its cut from side to side. */
function acanthusInto(b: CarvedBuilder, leaf: Leaf, turn: number, x = 0, z = 0, section: readonly Vec2[] = LEAF): void {
  const [out, side] = [v3(Math.sin(turn), 0, Math.cos(turn)), v3(Math.cos(turn), 0, -Math.sin(turn))];
  const at = (k: number): THREE.Vector3 => {
    const [r, y] = leaf[Math.min(leaf.length - 1, Math.max(0, k))] ?? [0, 0];
    return v3(x, 0, z).addScaledVector(out, r).setY(y);
  };
  // Its ends are fans about a point inside the section, off a flat back.
  const middle = section.reduce((sum, [, h]) => sum + h, 0) * (0.4 / section.length);
  const middles: THREE.Vector3[] = [];
  const rows = leaf.map(([, , w, d], k) => {
    const along = at(k + 1).sub(at(k - 1)).normalize();
    const face = new THREE.Vector3().crossVectors(side, along);
    middles.push(at(k).addScaledVector(face, middle * d));
    return section.map(([u, h]) => at(k).addScaledVector(side, u * w).addScaledVector(face, h * d));
  });
  const ring = (p: THREE.Vector3 | undefined): THREE.Vector3[] => section.map(() => (p ?? out).clone());
  carvedGridInto(b, [ring(middles[0]), ...rows, ring(middles.at(-1))], { wrapU: true, flip: true, soot: 0.07, gain: 1.1 });
}

/** The abacus seen from above: hollow sides between cut corners, `s` its size. */
function abacusRow(y: number, s: number): THREE.Vector3[] {
  const steps = [0.86, 0.5, 0, -0.5, -0.86];
  return [0, 1, 2, 3].flatMap((q) => steps.map((x) => {
    const z = 0.77 + 0.17 * (x / 0.86) ** 2;
    const [c, n] = [Math.cos((q * Math.PI) / 2), Math.sin((q * Math.PI) / 2)];
    return v3(s * (x * c - z * n), y, s * (z * c + x * n));
  }));
}

/** The great order's capital on the astragal at y = 0, for a shaft 0.645 m in radius there. */
function greatCapitalInto(b: CarvedBuilder): void {
  // Everything that looks down is brown with soot, and the bell behind the leaves is black with it (entrance-up).
  const held = [b.grime, b.under] as const;
  [b.grime, b.under] = [0.2, 0.6];
  b.soot = (_x, y) => (y < 0.1 ? 0.12 : y < 1 ? 0.7 : 0.45);
  const bell = new ProfilePen(0, 0).to(0.645, 0).to(0.65, 0.5).to(0.68, 0.85).to(0.75, 1.1).to(0.83, 1.24).to(0.83, 1.27).to(0, 1.27);
  latheInto(b, bell.close(), { segments: 16, profileCreaseDeg: 40 });
  for (let k = 0; k < 8; k++) {
    acanthusInto(b, LOWER, ((k + 0.5) * Math.PI) / 4);
    acanthusInto(b, UPPER, (k * Math.PI) / 4);
  }
  for (let q = 0; q < 4; q++) {
    const mark = b.vertexCount;
    for (const s of [1, -1] as const) {
      // A stem leaves the leaves, leans out and winds into the corner's volute; a smaller one winds inward.
      stemInto(b, [v3(s * 0.17, 0.72, 0.7), v3(s * 0.23, 0.9, 0.73), v3(s * 0.36, 1.08, 0.75), v3(s * 0.52, 1.225, 0.76), v3(s * 0.67, 1.24, 0.77)], (k) => [0.05, 0.06, 0.055, 0.05, 0.045][k] ?? 0.05, STRANDS);
      const turned = b.vertexCount;
      voluteInto(b, 0, 0, 0, 0.165, 0.1, s === 1 ? 1 : -1, { spokes: 10, start: Math.PI / 2, backShows: true });
      b.transform(turned, new THREE.Matrix4().makeRotationY((s * Math.PI) / 7).setPosition(s * 0.66, 1.115, 0.7));
      voluteInto(b, s * 0.115, 1.12, 0.74, 0.085, 0.1, s === 1 ? -1 : 1, { spokes: 8, start: Math.PI / 2, backShows: true });
    }
    // Between the inner volutes a palmette climbs to the flower on the abacus.
    b.soot = 0.12;
    studInto(b, v3(0, 0.92, 0.74), v3(1, 0, 0), Y, 0.1, 0.2, 0.11, 6, { sink: 0.06, backShows: true });
    b.soot = 0.18;
    studInto(b, v3(0, 1.38, 0.76), v3(1, 0, 0), Y, 0.14, 0.15, 0.13, 8, { sink: 0.06, lean: 0.5 });
    studInto(b, v3(0, 1.22, 0.77), v3(1, 0, 0), Y, 0.055, 0.11, 0.09, 6, { sink: 0.06 });
    b.transform(mark, new THREE.Matrix4().makeRotationY((q * Math.PI) / 2));
    // Behind the volutes a leaf reaches out under the corner.
    b.soot = 0.4;
    const horn = b.vertexCount;
    b.box([-0.09, 0.98, 0.6], [0.09, 1.27, 0.98]);
    b.transform(horn, new THREE.Matrix4().makeRotationY(((q + 0.5) * Math.PI) / 2));
  }
  b.soot = (_x, y) => (y > 1.52 ? 0.8 : y > 1.38 ? 0.12 : 0.2);
  const [foot, top] = [abacusRow(1.26, 0.93), abacusRow(1.53, 1)];
  carvedAbacus(b, [foot, abacusRow(1.3, 0.94), abacusRow(1.4, 0.99), abacusRow(1.41, 1.01), abacusRow(1.52, 1.01), top]);
  [b.grime, b.under] = held;
}

function carvedAbacus(b: CarvedBuilder, rows: readonly THREE.Vector3[][]): void {
  b.grid(rows, { wrapU: true, flat: true, flip: true });
  const [low, high] = [rows[0] ?? [], rows.at(-1) ?? []];
  b.planar([...low].map((p) => [p.x, p.z] as const).reverse(), [], v3(0, low[0]?.y ?? 0, 0), v3(1, 0, 0), v3(0, 0, 1));
  b.planar(high.map((p) => [p.x, -p.z] as const).reverse(), [], v3(0, high[0]?.y ?? 0, 0), v3(1, 0, 0), v3(0, 0, -1));
}

/** Height of the great capital from the astragal to the abacus's top. */
const CAPITAL_H = 1.53;

/** A great column, `D` across at its foot, in one piece: base, shaft and capital, `height` in all. Origin at the middle of its plinth's foot. */
export function greatColumn(D: number, upper: number, height: number): THREE.BufferGeometry {
  return cached('hunt-great-column', { D, upper, height }, () => {
    const b = new CarvedBuilder();
    b.joints = 'none';
    atticInto(b, D, 48);
    const shaft = height - D / 2 - CAPITAL_H;
    shaftInto(b, { diameter: D, height: shaft, taper: upper / D, fluted: true, flutes: FLUTES, detail: 'medium' }, D / 2, { across: 3, ends: [0, 0.2, 0.55, 1], rings: 2, ribs: 1, roll: 2 });
    const mark = b.vertexCount;
    greatCapitalInto(b);
    b.transform(mark, new THREE.Matrix4().makeTranslation(0, height - CAPITAL_H, 0));
    // Whole: leaving out what no one sees of it takes 16 ms at the start and spares 2,368 triangles in all.
    return b.build();
  });
}

/**
 * The great capital flattened against the wall for a pilaster `half` wide each side and standing `front` out: three leaves under four, the outer two turned
 * to the corners, with the same stems, volutes and hollow abacus. Origin on the wall's face at the neck.
 */
function flatCapitalInto(b: CarvedBuilder, half: number, front: number): void {
  const block = (y: number, x: number, z: number): THREE.Vector3[] => [v3(-x, y, 0), v3(-x, y, z), v3(x, y, z), v3(x, y, 0)];
  const slab = (rows: readonly THREE.Vector3[][]): void => {
    b.grid(rows, { wrapU: true, flat: true });
    b.polygon([...(rows[0] ?? [])].reverse());
    b.polygon(rows.at(-1) ?? []);
  };
  b.soot = (_x, y) => (y < 0.1 ? 0.12 : 0.4);
  slab([block(0, half, front), block(0.85, half + 0.03, front + 0.03), block(1.1, half + 0.1, front + 0.1), block(1.27, half + 0.16, front + 0.16)]);
  const section = LEAF.slice(0, 7);
  // The leaves' radii are measured from the round bell's axis; here the bell is flat, its face `front` out.
  const z = front - 0.645;
  for (const x of [-0.47, 0, 0.47]) acanthusInto(b, LOWER, 0, x, z, section);
  for (const s of [-1, 1]) {
    acanthusInto(b, UPPER, 0, s * 0.24, z, section);
    acanthusInto(b, UPPER, (s * Math.PI) / 4, s * (half - 0.62 * Math.SQRT1_2), front - 0.62 * Math.SQRT1_2, section);
  }
  for (const s of [1, -1] as const) {
    stemInto(b, [v3(s * 0.2, 0.72, front + 0.08), v3(s * 0.27, 0.9, front + 0.12), v3(s * 0.42, 1.08, front + 0.16), v3(s * 0.6, 1.225, front + 0.19), v3(s * 0.76, 1.24, front + 0.2)], (k) => [0.05, 0.06, 0.055, 0.05, 0.045][k] ?? 0.05, STRANDS);
    const turned = b.vertexCount;
    voluteInto(b, 0, 0, 0, 0.165, 0.1, s === 1 ? 1 : -1, { spokes: 10, start: Math.PI / 2, backShows: true });
    b.transform(turned, new THREE.Matrix4().makeRotationY((s * Math.PI) / 7).setPosition(s * 0.78, 1.115, front + 0.14));
    voluteInto(b, s * 0.13, 1.12, front + 0.15, 0.085, 0.1, s === 1 ? -1 : 1, { spokes: 8, start: Math.PI / 2, backShows: true });
  }
  b.soot = (_x, y) => (y > 1.52 ? 0.8 : y > 1.38 ? 0.12 : 0.2);
  const cover = (y: number, s: number): THREE.Vector3[] => [v3(-0.95 * s, y, 0), ...[-0.95, -0.55, 0, 0.55, 0.95].map((x) => v3(x * s, y, front + s * (0.19 + 0.17 * (x / 0.95) ** 2))), v3(0.95 * s, y, 0)];
  const rows = [cover(1.26, 0.93), cover(1.4, 0.99), cover(1.41, 1.01), cover(1.52, 1.01), cover(CAPITAL_H, 1)];
  b.grid(rows, { wrapU: true, flat: true });
  for (const [row, up] of [[rows[0] ?? [], false], [rows.at(-1) ?? [], true]] as const) {
    const [u, w] = [v3(1, 0, 0), v3(0, 0, up ? -1 : 1)];
    const outline = row.map((p) => [p.x, up ? -p.z : p.z] as const);
    b.planar(up ? outline : outline.reverse(), [], v3(0, row[0]?.y ?? 0, 0), u, w);
  }
  b.soot = 0.18;
  studInto(b, v3(0, 1.38, front + 0.18), v3(1, 0, 0), Y, 0.14, 0.15, 0.13, 8, { sink: 0.06, lean: 0.5 });
}

/** The pilaster behind each great column, in one piece, its capital dirty where the column's own shelters it. Origin at its foot on the wall's face. */
export function greatPilaster(width: number, height: number, projection: number): THREE.BufferGeometry {
  return cached('hunt-great-pilaster', { width, height, projection }, () => {
    const b = new CarvedBuilder();
    b.joints = 'none';
    // The library's base and shaft, ended where the column's own astragal stands; its capital is a little higher than the front's.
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
    const lib = columnParts({ order: 'ionic', diameter: D, height, detail: 'medium' });
    atticInto(b, D, 56);
    const fluted = (k: number): boolean => Math.abs(k - FLUTES / 2) > 1;
    shaftInto(b, { diameter: D, height: height - 0.86 * D, taper: 5 / 6, fluted: true, flutes: FLUTES, detail: 'medium' }, D / 2, { across: 4, ends: [0, 0.12, 0.4, 1], rings: 2, ribs: 2, roll: 4, fluted });
    b.soot = (x, y, z) => (y < height - 0.1 * D && Math.hypot(x, z) < 0.47 * D ? 0.3 : 0.08);
    b.append(lib.capital);
    // The scrolls' and their eyes' flat backs lie in the rolls between them, up to where they rise over the rolls' tops; the abacus's back is on the pier.
    const rolls = [0, height - 0.25 * D] as const;
    const bare = against(b.build(), ['-z', 0.297 * D, undefined, rolls], ['+z', -0.297 * D, undefined, rolls], ['-z', 0.291 * D], ['+z', -0.291 * D], ['-z', -0.56 * D]);
    // Visitors walk right past it, on the floor or a step or two lower outside, and look across at its head from the balcony over the hall.
    return seenAt(bare, { eyes: 1.6, out: 0.3 }, { eyes: 1.1, out: 0.3 }, { eyes: 8.4, out: 6 });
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
    shaftInto(b, { diameter: D, height: foot - D / 2, taper: 5 / 6, fluted: true, flutes: FLUTES, detail: 'medium' }, D / 2, { across: 3, ends: [0, 0.4, 1], rings: 1, ribs: 1, roll: 3, fluted, crown });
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
