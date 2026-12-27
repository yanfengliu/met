/**
 * Athena's head crowns each arch, a helmet pushed back over her brow. The scrolled bands flank a roll on a leafy console whose foot ends at
 * the inner edge of the archivolt (exterior-images.md #1, #4 and #84).
 * Evidence: Epicgenius 2023 (frame 31), where two of the keys are seen from 9 degrees either side, so that each point's place could be reckoned from both; and
 * PerpetualTraveler 2022 (entrance-up) from right below. The helmet is a plain, smooth dome of the Corinthian kind: two arched eye holes with a guard for the
 * nose between them, and its cheek-pieces, parted by a notch, jut 0.35 m over the brow, dark beneath. A spray of five leaves lies at each temple; the hair falls
 * in deep curls and then in strands to the shoulders. The bands are flat and 0.16 m wide; each rolls back at its head in turns that step outward and get smaller.
 * Frame: origin at the key's foot on the wall's face, +Z out. The top stands 1.85 m over it.
 */
import * as THREE from 'three';

import type { V3 } from '../lib/builder.js';
import { cached } from '../lib/cache.js';
import { seededRandom } from '../lib/organic.js';
import { against } from '../lib/shown.js';
import { CarvedBuilder, studInto } from './carve.js';
import { faceInto, NEAR_FACE } from './face.js';
import { sheetInto, type Sheet } from './locks.js';
import { reliefInto, stainedGridInto, type Vec2 } from './relief.js';

const v3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
const HANDS = [1, -1] as const;

/** Half the turns round the helmet from its front, degrees: the nose-guard's edge, the cheek-piece's lip, and on to its side. */
const TURNS = [0, 4.5, 9, 17, 28, 42, 58, 75, 90] as const;
/** The helmet's middle line, upward: height, how far out its front stands, half its width, and what is cut there. */
const HELMET: readonly (readonly [y: number, front: number, half: number, cut: 'rim' | 'notch' | 'guard' | 'eye' | 'brow' | 'dome'])[] = [
  [1.085, 0.95, 0.265, 'rim'], [1.19, 0.85, 0.268, 'notch'], [1.32, 0.735, 0.263, 'guard'], [1.415, 0.675, 0.254, 'eye'], [1.435, 0.68, 0.253, 'brow'],
  [1.56, 0.61, 0.242, 'dome'], [1.69, 0.51, 0.202, 'dome'], [1.785, 0.4, 0.14, 'dome'], [1.826, 0.33, 0.08, 'dome'], [1.84, 0.27, 0, 'dome'],
];
/** Where the helmet is widest, out from the wall, and the level inside it that the brow goes up to. */
const HEAD = { z: 0.27, inside: 1.17 } as const;

function helmetInto(b: CarvedBuilder): void {
  const turns = [...TURNS.slice(1).reverse().map((a) => -a), ...TURNS];
  const rows = HELMET.map(([y, front, half, cut]) => {
    const row = turns.map((deg) => {
      const [a, away] = [(deg * Math.PI) / 180, Math.abs(deg)];
      let [up, out] = [0, 0];
      // The rim climbs from the lips of the cheek-pieces to the temples; between the lips it is cut back to a notch.
      if (cut === 'rim') [up, out] = away < 5 ? [0.075, -0.09] : [0.1 * Math.max(0, (away - 40) / 50), 0];
      if (cut === 'notch') [up, out] = away < 5 ? [0, -0.035] : [0.04 * (away / 90), 0];
      if (cut === 'guard') out = away < 5 ? 0.02 : 0;
      // The arch over each eye: highest in its middle, low at its outer end.
      if (cut === 'eye' || cut === 'brow') up = away < 5 ? 0 : [0, 0.03, 0.02, -0.045][TURNS.findIndex((t) => t === away) - 2] ?? 0;
      if (cut === 'eye') out = away < 5 ? 0.02 : away < 45 ? -0.035 : 0;
      if (cut === 'brow') out = away < 45 ? 0.012 : 0;
      // The dome is fuller in plan than an ellipse, the rim comes nearly to a point.
      const [s, c] = [Math.sin(a), Math.cos(a)];
      const plump = cut === 'rim' ? 1.75 : cut === 'notch' ? 1.95 : 2.3;
      const full = (Math.abs(s) ** plump + c ** plump) ** (-1 / plump);
      return v3(half * full * s, y + up, HEAD.z + (front + out - HEAD.z) * full * c);
    });
    return [v3((row[0]?.x ?? 0) * 0.94, row[0]?.y ?? 0, 0), ...row, v3((row.at(-1)?.x ?? 0) * 0.94, row.at(-1)?.y ?? 0, 0)];
  });
  const level = (j: number): string => HELMET[j]?.[3] ?? 'dome';
  stainedGridInto(b, rows, (i, j) => {
    const away = Math.abs(turns[i - 1] ?? 90);
    if (level(j) === 'eye') return away < 5 ? 0.05 : away < 45 ? 0.75 : 0.04;
    return level(j) === 'notch' && away < 5 ? 0.35 : 0.04;
  });
  // Under the rim, back to the brow.
  const rim = rows[0] ?? [];
  const inner = rim.map((p) => v3(0.78 * p.x, HEAD.inside, Math.min(p.z, 0.3 + 0.52 * (p.z - 0.3))));
  stainedGridInto(b, [inner, rim], (_i, j) => (j === 0 ? 0.75 : 0.3));
  b.soot = 0.8;
  b.polygon([...inner].reverse());
}

/** A band's face from its foot to the wall behind its head, as (out from the wall, up). */
const BAND: readonly Vec2[] = [[0.35, 0.36], [0.375, 0.56], [0.43, 0.8], [0.515, 1.02], [0.565, 1.2], [0.555, 1.34], [0.475, 1.46], [0.33, 1.53], [0.16, 1.51], [0, 1.4]];
const BAND_HALF = 0.08;
/** The middle of a band by height: the two lean apart. */
const bandX = (y: number): number => 0.33 + 0.134 * (y - 0.36);
/** A ring round a line along X: where along it, its radius, its soot, and the height of its middle. */
type Ring = readonly [x: number, r: number, soot: number, y: number];
/** The turns beside a band's head, and how far out from the wall they wind. */
const COILS: readonly Ring[] = [[0.47, 0.222, 0.2, 1.165], [0.595, 0.215, 0.06, 1.17], [0.565, 0.155, 0.95, 1.195], [0.64, 0.15, 0.08, 1.2], [0.615, 0.068, 0.95, 1.195], [0.665, 0.064, 0.1, 1.195]];
const COIL_Z = 0.275;

/** Rings about a line along X that runs `out` from the wall, joined into one round; `turns` says how much of it, in degrees over its front. */
function roundInto(b: CarvedBuilder, rings: readonly Ring[], out: number, turns: readonly number[]): void {
  const rows = rings.map(([x, r, , up]) => turns.map((deg) => {
    const a = (deg * Math.PI) / 180;
    return v3(x, up + r * Math.sin(a), out + r * Math.cos(a));
  }));
  stainedGridInto(b, rows, (_i, j) => rings[j]?.[2] ?? 0, { flip: (rings.at(-1)?.[0] ?? 0) > (rings[0]?.[0] ?? 0) });
}

function bandInto(b: CarvedBuilder, s: 1 | -1): void {
  const rows = BAND.map(([z, y]) => [-1, 1].map((e) => v3(s * bandX(y) + e * BAND_HALF, y, z)));
  b.soot = (_x, y) => (y > 1.49 ? 0.3 : 0.05);
  // One plane folds into the next, so its faces are smooth along it and its two edges sharp.
  stainedGridInto(b, rows, (_i, j) => (j > 6 ? 0.35 : 0.04));
  for (const e of [0, 1] as const) {
    const edge = rows.map((row) => row[e] ?? v3(0, 0, 0));
    const wall = edge.map((p) => p.clone().setZ(0));
    // Dark beside the hair, pale beyond.
    b.soot = (e === 1) === (s === 1) ? 0.12 : 0.55;
    b.grid(e === 1 ? [edge, wall] : [wall, edge], { flat: true, flip: true });
  }
  const foot = rows[0] ?? [];
  b.polygon([...foot.map((p) => p.clone().setZ(0)), ...[...foot].reverse()]);
  const around = [0, 36, 72, 108, 144, 180, 216, 252, 288, 324, 360];
  roundInto(b, COILS.map(([x, r, soot, y]) => [s * x, r, soot, y] as const), COIL_Z, around);
  const [end, r, , up] = COILS.at(-1) ?? [0, 0, 0, 0];
  b.soot = 0.15;
  const cap = around.slice(0, -1).map((deg) => v3(s * end, up + r * Math.sin((deg * Math.PI) / 180), COIL_Z + r * Math.cos((deg * Math.PI) / 180)));
  b.polygon(s === 1 ? cap.reverse() : cap);
}

/** The roll across the key's foot, from its middle out: three rings, a waisted drum, a disc and the small end of its scroll. */
const ROLL: readonly (readonly [x: number, r: number, soot: number])[] = [
  [0, 0.108, 0.06], [0.03, 0.1, 0.1], [0.037, 0.082, 0.95], [0.062, 0.1, 0.15], [0.072, 0.083, 0.8], [0.2, 0.092, 0.12], [0.268, 0.155, 0.7], [0.277, 0.17, 0.06], [0.365, 0.17, 0.1], [0.35, 0.09, 0.95], [0.48, 0.08, 0.12], [0.485, 0, 0.6],
];
const ROLL_AT = { z: 0.33, y: 0.4 } as const;

/** A leaf with a sharp midrib, from its foot to its tip, `half` wide each side, both faces of it. */
function leafInto(b: CarvedBuilder, foot: THREE.Vector3, tip: THREE.Vector3, half: number, out: THREE.Vector3): void {
  const along = tip.clone().sub(foot);
  const side = new THREE.Vector3().crossVectors(along, out).normalize();
  const face = new THREE.Vector3().crossVectors(side, along).normalize();
  const at = (t: number, u: number, h: number): THREE.Vector3 => foot.clone().addScaledVector(along, t).addScaledVector(side, u * half).addScaledVector(face, h * half);
  const [rib, back] = [at(0.5, 0, -0.15), at(0.45, 0, -0.8)];
  const rim = [foot, at(0.3, 0.85, 0.35), at(0.68, 0.8, 0.45), tip, at(0.68, -0.8, 0.45), at(0.3, -0.85, 0.35)];
  rim.forEach((p, k) => {
    const q = rim[(k + 1) % rim.length] ?? p;
    b.soot = k < 3 ? 0.1 : 0.2;
    b.polygon([p, q, rib]);
    b.soot = 0.75;
    b.polygon([q, p, back]);
  });
}
/** The five leaves of a spray, each from its foot to its tip, for the side +X. */
const SPRAY: readonly (readonly [foot: V3, tip: V3])[] = [
  [[0.285, 1.36, 0.52], [0.297, 1.535, 0.45]], [[0.335, 1.29, 0.57], [0.44, 1.44, 0.58]], [[0.262, 1.2, 0.63], [0.37, 1.31, 0.61]], [[0.285, 1.24, 0.61], [0.205, 1.35, 0.62]], [[0.3, 1.36, 0.53], [0.22, 1.465, 0.53]],
];

/** The hair on the side +X: it waves down beside the face in three thick locks, from under the helmet's rim to behind the roll. Its first line lies along the face, its last along the band. */
const HAIR: Sheet = { kind: 'mane', strands: 3, deep: 0.05, wave: [0.32, 1.7], curls: [0.42, 4.2], steps: 13, soot: 0.3, lines: [
  [[0.205, 1.19, 0.5], [0.2, 0.96, 0.4], [0.165, 0.73, 0.35], [0.17, 0.48, 0.33]],
  [[0.27, 1.21, 0.56], [0.275, 0.98, 0.5], [0.245, 0.74, 0.42], [0.225, 0.48, 0.36]],
  [[0.345, 1.19, 0.46], [0.325, 0.97, 0.42], [0.3, 0.74, 0.35], [0.275, 0.48, 0.3]],
] };

/** The knot of cloth on a shoulder, over the roll: rings from its rim in, with their share of its size, height and soot. */
const KNOT: readonly (readonly [size: number, z: number, soot: number])[] = [[1, 0.36, 0.6], [0.78, 0.42, 0.06], [0.5, 0.425, 0.25], [0.36, 0.4, 0.7], [0, 0.405, 0.6]];
function knotInto(b: CarvedBuilder, s: 1 | -1): void {
  const rows = KNOT.map(([size, z]) => Array.from({ length: 8 }, (_, k) => {
    const a = (2 * Math.PI * k) / 8 + 0.3;
    return v3(s * 0.176 + 0.088 * size * Math.cos(a), 0.515 + 0.046 * size * Math.sin(a) - 0.012 * (1 - size), z);
  }));
  stainedGridInto(b, rows, (_k, j) => KNOT[j]?.[2] ?? 0.5, { wrapU: true });
  b.soot = 0.8;
  b.polygon([...(rows[0] ?? [])].reverse());
}

/**
 * The console under the roll, in its shade: an acanthus whose lobes are parted by drilled holes, between two scrolls that show their dark ends, with a small leaf's
 * pale tip curling out over it. It ends flush with the arch's edge (frame 31; Haklai 2012; Schneider 2019).
 */
function consoleInto(b: CarvedBuilder): void {
  const lines: readonly (readonly [x: number, out: number, soot: number])[] = [[-0.28, -0.05, 0.85], [-0.2, -0.01, 0.7], [-0.135, 0.03, 0.4], [-0.09, -0.02, 0.9], [-0.045, 0.025, 0.42], [0, 0.005, 0.7], [0.045, 0.025, 0.42], [0.09, -0.02, 0.9], [0.135, 0.03, 0.4], [0.2, -0.01, 0.7], [0.28, -0.05, 0.85]];
  const slope: readonly Vec2[] = [[0.15, 0.115], [0.215, 0.13], [0.265, 0.185], [0.295, 0.255], [0.3, 0.34]];
  // Its rows run from the arch's edge up and out; what it stands out goes out and a little down.
  const rows = slope.map(([z, y], j) => lines.map(([x, out]) => v3(x * (0.92 + 0.02 * j), y - (j === 0 ? 0 : 0.3 * out), z + (j === 0 ? 0.4 : 1) * out)));
  stainedGridInto(b, rows, (i, j) => Math.min(1, (lines[i]?.[2] ?? 0.4) + (j === 0 || j === 4 ? 0.3 : 0)), { pierced: (i, j) => (j === 2 && (i === 3 || i === 6)) || (j === 3 && (i === 1 || i === 8)) });
  b.soot = 0.8;
  const [low, high] = [rows[0] ?? [], rows.at(-1) ?? []];
  const flank = (e: 0 | -1): THREE.Vector3[] => [...rows.map((row) => row.at(e) ?? v3(0, 0, 0)), v3(high.at(e)?.x ?? 0, high.at(e)?.y ?? 0, 0), v3(low.at(e)?.x ?? 0, low.at(e)?.y ?? 0, 0)];
  b.polygon(flank(0));
  b.polygon(flank(-1).reverse());
  b.grid([low, low.map((p) => p.clone().setZ(0))], { flat: true, flip: true });
  b.grid([high, high.map((p) => p.clone().setZ(0))], { flat: true });
  b.soot = (_x, _y, z) => (z > 0.345 ? 0.1 : 0.7);
  studInto(b, v3(0, 0.262, 0.335), v3(1, 0, 0), v3(0, 0.88, 0.47).normalize(), 0.05, 0.042, 0.035, 6, { sink: 0.03 });
  const down = new THREE.Vector3(0, -0.6, 0.8);
  for (const s of HANDS) {
    const mark = b.vertexCount;
    const spokes = 9;
    const rings: readonly (readonly [r: number, h: number, soot: number])[] = [[0.07, -0.06, 0.95], [0.067, 0.02, 0.6], [0.052, 0.034, 0.5], [0.042, 0, 1], [0.036, 0.028, 0], [0, 0.034, 0]];
    stainedGridInto(b, rings.map(([r, h]) => Array.from({ length: spokes }, (_, k) => {
      const a = (2 * Math.PI * k) / spokes;
      const wound = r * (1 + (s * 0.16 * k) / spokes);
      return v3(wound * Math.cos(a), wound * Math.sin(a), h);
      // The knob inside catches light on its upper half alone.
    })), (k, j) => (j < 4 ? (rings[j]?.[2] ?? 0.5) : j === 4 && Math.sin((2 * Math.PI * k) / spokes) > 0.1 ? 0.12 : 0.9), { wrapU: true });
    b.soot = 1;
    b.polygon(Array.from({ length: spokes }, (_, k) => {
      const [a, wound] = [(2 * Math.PI * k) / spokes, 0.07 * (1 + (s * 0.16 * k) / spokes)];
      return v3(wound * Math.cos(a), wound * Math.sin(a), -0.06);
    }).reverse());
    b.transform(mark, new THREE.Matrix4().makeBasis(v3(1, 0, 0), new THREE.Vector3().crossVectors(down, v3(1, 0, 0)), down).setPosition(s * 0.225, 0.17, 0.25));
  }
}

/** One keystone. */
export function athenaKey(): THREE.BufferGeometry {
  return cached('hunt-athena-key', {}, () => {
    const b = new CarvedBuilder();
    b.joints = 'none';
    [b.grime, b.under] = [0.08, 0.35];
    b.soot = 0.5;
    b.box([-0.33, 0.4, 0], [0.33, 1.45, 0.2], ['-z']);
    // Neck and breast.
    const neck: readonly (readonly [y: number, half: number, z: number])[] = [[0.42, 0.3, 0.31], [0.5, 0.24, 0.35], [0.6, 0.15, 0.36], [0.8, 0.135, 0.44]];
    reliefInto(b, neck.map(([y, half, z]) => [-1, -0.72, -0.3, 0.3, 0.72, 1].map((u) => v3(u * half, y, 0.2 + (z - 0.2) * Math.sqrt(1 - 0.98 * u * u)))), (_i, j) => (j === 3 ? 0.6 : 0.08), 0.18);
    const mark = b.vertexCount;
    faceInto(b, { w: 0.222, h: 0.245, lean: 0.72, relief: 1.13 }, NEAR_FACE);
    b.transform(mark, new THREE.Matrix4().makeTranslation(0, 0.95, 0.24));
    helmetInto(b);
    const next = seededRandom(1902);
    for (const s of HANDS) {
      sheetInto(b, HAIR, ([x, y, z]) => v3(s * x, y, z), next, 0.15);
      bandInto(b, s);
      for (const [foot, tip] of SPRAY) leafInto(b, v3(s * foot[0], foot[1], foot[2]), v3(s * tip[0], tip[1], tip[2]), 0.036, v3(s * 0.35, 0.35, 1));
      knotInto(b, s);
    }
    const around = [-125, -88, -52, -16, 22, 62, 100, 125];
    const half = (s: 1 | -1): Ring[] => ROLL.map(([x, r, soot]) => [s * x, r, soot, ROLL_AT.y] as const);
    roundInto(b, [...half(-1).reverse(), ...half(1).slice(1)], ROLL_AT.z, around);
    consoleInto(b);
    return against(b.build(), ['-z', 0]);
  });
}
