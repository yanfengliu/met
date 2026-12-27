/**
 * The women's heads on the attic, each under a scallop shell, between two torches, on a collar of scrolls.
 * The view from across Fifth Avenue (exterior-images.md #2) shows where the shell projects above the coping. The two views looking north
 * (exterior-images.md #22 and #23) show the depth of the hood and the turn of the heads at the corners.
 * Evidence: Epicgenius 2023 (frame 31, at 2 mm to a pixel) for the forms and the sizes: the shell is a fan of five deep bowls, each like a spoon, parted by bundles
 * of thin ribs that end in a knob at its scalloped rim; it springs from behind the hair, its lowest bowls end about 0.65 m over the course, and its top arches
 * forward as far as the nose, so that its bowls lie in the dark. The face is full and even, about 0.36 by 0.56 m. The hair is parted, rolls over the temples in curls 0.65 m across that end level with the eyes, and is tied in a
 * bow on the crown; ribbons fall either side of the neck; the torches stand 0.54 m out on fluted necks with a ring and a drum, their flames rise over the
 * parapet and curl in to the shell; on the breast a string of beads hangs between two rolled cuffs, from which a ribbed scroll opens to each side round a leaf over a
 * long leaf that ends in a curl; half a fluted shell hangs over the course below. Schneider 2019 (front-axis, zoomed) with frame 31, two
 * views from 10 m apart, for the depths, and so for the shell's top, 1.28 m over the course and 0.7 m out, and its width, 1 m.
 * At the corners of the breaks the head looks out along the diagonal, while the collar and the torches keep to the two walls.
 * It is cream stone that the rain washes, but the shell's rim and the torches have stayed grey. The backs, which no photograph shows, are plain: a guess.
 * Frame: origin at the foot of its middle on the parapet's face, +Z out of the building, +Y up.
 */
import * as THREE from 'three';

import { shellPlace } from '../finish-carving.js';
import { cached } from '../lib/cache.js';
import { seededRandom } from '../lib/organic.js';
import { CarvedBuilder, studInto } from './carve.js';
import { faceInto, SMALL_FACE } from './face.js';
import { bladeInto } from './foliage.js';
import { sheetInto, type Sheet } from './locks.js';
import { leafGridInto, reliefInto, stainedGridInto, stemInto, table, type Vec2 } from './relief.js';

const v3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);
const HANDS = [1, -1] as const;

/** The dirt over all that stands on the skyline. */
export const WEATHERED = 0.16;

/** How far over the course the ground of it all ends. */
const FOOT = 0.05;
/** The middle of the face, half its size, and how far its plane stands out; and its outline, whose jaw is broad. */
const HEAD = { y: 0.605, w: 0.18, h: 0.28, z: 0.25 } as const;
const JAW: readonly Vec2[] = [[-1, 0.28], [-0.95, 0.44], [-0.86, 0.67], [-0.72, 0.83], [-0.5, 0.95], [-0.25, 1], [0.35, 1], [0.65, 0.96], [0.85, 0.9], [1, 0.8]];
/** The ring behind the hair from which the shell springs: its middle's height, its half-sizes, and how far out it lies. */
const RING = { y: 0.84, rx: 0.27, ry: 0.19, z: 0.17 } as const;
/** The shell's rim from the middle of its top bowl down to the lowest one beside the neck: degrees over the level about the ring's middle, how far off that it lies, and how far out it stands. */
const RIM: readonly (readonly [deg: number, r: number, z: number])[] = [[-27, 0.44, 0.325], [-21, 0.5, 0.33], [-8, 0.548, 0.35], [7, 0.552, 0.38], [16, 0.553, 0.41], [24, 0.54, 0.46], [36, 0.515, 0.55], [48, 0.475, 0.59], [60, 0.445, 0.62], [74, 0.425, 0.66], [90, 0.418, 0.685]];
const RIM_R: readonly Vec2[] = RIM.map(([deg, r]) => [deg, r]);
const RIM_Z: readonly Vec2[] = RIM.map(([deg, , z]) => [deg, z]);
/** Where its nine parts meet, from the right foot over the top: five bowls, and a bundle of ribs between each two. */
const PARTS = [-27, 8, 21, 52, 69, 111, 128, 159, 172, 207] as const;
/** A bowl needs its centre and the two shoulders to round its rim. The ribs fit in two facets at twenty metres above eye level. */
const ACROSS = { bowl: [0, 0.16, 0.5, 0.84, 1], ribs: [0, 0.5, 1] } as const;
const across = (part: number): readonly number[] => ACROSS[part % 2 === 1 ? 'ribs' : 'bowl'];
/** From the ring to the rim: how deep a bowl is sunk there, as a share of the most, and how far the whole shell is cupped. */
const ALONG: readonly (readonly [t: number, sunk: number, cupped: number])[] = [[0, 0, 0], [0.3, 0.75, 0.03], [0.62, 1, 0.035], [0.88, 0.55, 0.015], [1, 0, 0]];
const BOWL = 0.085;
/** The rim is cut back where a bowl and a bundle of ribs meet; the bowl runs out past that in a round lobe, `round` being 0 at its edges and 1 in its middle, and the ribs in their knob. */
const NOTCH = 0.945;
const lobe = (round: number): number => NOTCH + 0.085 * round ** 0.6;
const KNOB = 1;
/** The level of the shell's foot, beside the hair. */
const SHELL_FOOT = 0.61;

/** The shell. `broken` tells which part of its rim has lost a piece, if any. */
function shellInto(b: CarvedBuilder, next: () => number, broken: number): void {
  /** At `deg` round it and the share `t` of the way out to the rim, `sunk` metres behind the straight line between them, the rim cut back to `reach`. */
  const at = (deg: number, t: number, sunk: number, reach = 1): THREE.Vector3 => {
    const a = (deg * Math.PI) / 180;
    const half = deg > 90 ? 180 - deg : deg;
    const [r0, r1, z1] = [Math.hypot(RING.rx * Math.cos(a), RING.ry * Math.sin(a)), table(RIM_R, half) * reach, table(RIM_Z, half)];
    const length = Math.hypot(r1 - r0, z1 - RING.z);
    const r = r0 + (r1 - r0) * t + (sunk * (z1 - RING.z)) / length;
    return v3(r * Math.cos(a), RING.y + r * Math.sin(a), RING.z + (z1 - RING.z) * t - (sunk * (r1 - r0)) / length);
  };
  const worn = PARTS.map(() => 0.985 + 0.02 * next());
  const parts = PARTS.slice(1).map((to, k) => {
    const [from, bowl] = [PARTS[k] ?? 0, k % 2 === 0];
    return ALONG.map(([t, deep, cupped]) => across(k).map((share) => {
      const u = 2 * share - 1;
      const round = 1 - u * u;
      const reach = round > 0 ? (bowl ? lobe(round) : KNOB) * (worn[k] ?? 1) : NOTCH;
      return at(from + (to - from) * share, k === broken && round > 0 ? Math.min(t, 0.62 + 0.68 * (t - 0.62)) : t, cupped + (bowl ? BOWL * deep * Math.max(0, round) ** 0.7 : 0), reach);
    }));
  });
  parts.forEach((rows, k) => {
    leafGridInto(b, 'shell', rows, (i, j) => shellPlace(k % 2 === 0, 2 * (across(k)[i] ?? 0) - 1, ALONG[j]?.[0] ?? 0), { flip: true });
  });
  // Its plain back runs from the rim close behind each bowl, and down to a line under the parapet's top.
  const behind = parts.map((_, k) => {
    const [from, to] = [PARTS[k] ?? 0, PARTS[k + 1] ?? 0];
    return [[from, 0.105, NOTCH], ...(k % 2 === 0 ? [[(3 * from + to) / 4, 0.16, lobe(1)], [(from + 3 * to) / 4, 0.16, lobe(1)]] : []), [to, 0.105, NOTCH]].map(([deg = 0, sunk = 0, reach = 1]) => at(deg, 0.74, sunk, reach));
  });
  b.soot = 0.8;
  parts.forEach((rows, k) => {
    const [rim, back] = [rows.at(-1) ?? [], behind[k] ?? []];
    // One triangle on every stretch of the rim, and one on every stretch of the line behind it.
    for (let i = 0, j = 0; i + 1 < rim.length || j + 1 < back.length;) {
      const [p, q] = [rim[i] ?? v3(0, 0, 0), back[j] ?? v3(0, 0, 0)];
      if (j + 1 >= back.length || (i + 1 < rim.length && (i + 0.5) / (rim.length - 1) <= (j + 0.5) / (back.length - 1))) b.polygon([p, q, rim[(i += 1)] ?? p]);
      else b.polygon([p, q, back[(j += 1)] ?? q]);
    }
  });
  const middle = behind.flatMap((line, k) => line.slice(k === 0 ? 0 : 1));
  const hind = middle.map((p) => v3(0.75 * p.x, Math.min(0.91, RING.y + 0.8 * (p.y - RING.y)), -0.3));
  b.grid([middle, hind], { flip: true });
  // Straight down each side of its foot, the ground that the head stands before, and the underside.
  const ends = [parts[0]?.map((row) => row[0] ?? v3(0, 0, 0)) ?? [], parts.at(-1)?.map((row) => row.at(-1) ?? v3(0, 0, 0)) ?? []] as const;
  const [right, left] = ends.map((edge, e) => [...edge, middle.at(-e) ?? v3(0, 0, 0), hind.at(-e) ?? v3(0, 0, 0)]);
  const foot = (edge: readonly THREE.Vector3[]): THREE.Vector3[] => edge.map((p) => v3(0.86 * p.x, SHELL_FOOT, p.z > RING.z ? RING.z + 0.4 * (p.z - RING.z) : p.z));
  const [r, l] = [foot(right ?? []), foot(left ?? [])];
  b.soot = 1;
  b.grid([r, right ?? []], { flat: true });
  b.grid([left ?? [], l], { flat: true });
  const ring = parts.flatMap((rows, k) => (rows[0] ?? []).slice(k === 0 ? 0 : 1));
  b.polygon([...ring, l[0] ?? v3(0, 0, 0), r[0] ?? v3(0, 0, 0)]);
  b.back(() => { b.polygon([...hind].reverse().concat(r.at(-1) ?? v3(0, 0, 0), l.at(-1) ?? v3(0, 0, 0))); });
  b.polygon([...r, ...[...l].reverse()].reverse());
}

/** The hair on the side +X: three waving locks from the parting over the temple to the curls beside the eye. Its first line lies along the brow and leaves a dark gap beside the cheek, its last lies against the shell. */
const HAIR: Sheet = { kind: 'curls', strands: 3, deep: 0.05, wave: [0.25, 1.5], curls: [0.55, 2.7], steps: 6, soot: 0.12, lines: [
  [[0, 0.835, 0.48], [0.115, 0.785, 0.455], [0.197, 0.69, 0.385], [0.22, 0.585, 0.315]],
  [[0, 0.895, 0.5], [0.14, 0.86, 0.475], [0.262, 0.76, 0.385], [0.268, 0.605, 0.31]],
  [[0, 0.95, 0.44], [0.15, 0.93, 0.39], [0.3, 0.81, 0.29], [0.315, 0.625, 0.24]],
] };

/** A torch from its foot up: height, radius, how far it leans out, and the soot of its ridges and of the grooves between them. */
const TORCH: readonly (readonly [y: number, r: number, lean: number, ridge: number, groove: number])[] = [
  [0.24, 0.085, 0, 0.6, 0.9], [0.335, 0.05, 0, 0.6, 1], [0.39, 0.092, 0, 0.45, 0.7], [0.56, 0.1, 0, 0.5, 0.75], [0.6, 0.06, 0, 0.95, 1], [0.7, 0.11, 0, 0.55, 0.9], [0.8, 0.115, 0.045, 0.55, 0.9], [0.92, 0.095, 0.06, 0.6, 0.9], [1.01, 0, -0.03, 0.7, 0.7],
];
const TORCH_AT = { x: 0.545, z: 0.14 } as const;

function torchInto(b: CarvedBuilder, s: 1 | -1, short: boolean): void {
  const rings = short ? [...TORCH.slice(0, -2), [0.88, 0, 0.03, 0.6, 0.6] as const] : TORCH;
  const sides = 5;
  stainedGridInto(b, rings.map(([y, r, lean], j) => Array.from({ length: sides }, (_, k) => {
    // The flame is wound: each ring stands a little round from the one under it.
    const a = (2 * Math.PI * (k + (j > 5 ? 0.3 * s * (j - 5) : 0))) / sides;
    return v3(s * (TORCH_AT.x + lean) + r * Math.cos(a), y, TORCH_AT.z - r * Math.sin(a));
  })), (k, j) => rings[j]?.[k % 2 === 0 ? 3 : 4] ?? 0.5, { wrapU: true });
  b.soot = 0.8;
  const [y, r] = rings[0] ?? [0, 0];
  b.polygon(Array.from({ length: sides }, (_, k) => v3(s * TORCH_AT.x + r * Math.cos((2 * Math.PI * k) / sides), y, TORCH_AT.z + r * Math.sin((2 * Math.PI * k) / sides))));
}

/** A ribbon of two ribs with a groove between them, and its flat back. */
const BAND: readonly Vec2[] = [[1, 0], [0.8, 0.75], [0.15, 0.3], [-0.6, 0.85], [-1, 0]];
/** The scroll that opens beside the breast, from the cuff round to its end, and the long leaf below it, whose end turns over and down: where each runs and how wide it is. */
const SCROLL: readonly (readonly [x: number, y: number, z: number, r: number])[] = [[0.12, 0.15, 0.2, 0.06], [0.24, 0.125, 0.2, 0.075], [0.37, 0.185, 0.19, 0.08], [0.405, 0.315, 0.2, 0.075], [0.355, 0.42, 0.21, 0.055], [0.28, 0.405, 0.18, 0.025]];
const LEAF: readonly (readonly [x: number, y: number, z: number, r: number])[] = [[0.32, 0.085, 0.14, 0.035], [0.45, 0.115, 0.18, 0.055], [0.55, 0.21, 0.2, 0.07], [0.655, 0.225, 0.2, 0.075], [0.71, 0.14, 0.17, 0.05]];
/** A curl beside the hair, at the shell's lowest end. */
const CURL = { x: 0.375, y: 0.605, z: 0.2, r: 0.07 } as const;

/** What lies to one side of the breast: the scroll and the leaf in it, the long leaf, a ribbon that falls from under the hair, and the curl by the torch. */
function sideInto(b: CarvedBuilder): void {
  for (const path of [SCROLL, LEAF]) stemInto(b, path.map(([x, y, z]) => v3(x, y, z)), (k) => path[k]?.[3] ?? 0.05, BAND, { drawn: 'frond' });
  // Its eye is black.
  b.soot = (_x, _y, z) => (z > CURL.z ? 1 : 0.05);
  studInto(b, v3(CURL.x, CURL.y, CURL.z), v3(1, 0, 0), v3(0, 1, 0), CURL.r, CURL.r, 0.05, 5, { sink: 0.02 });
  bladeInto(b, v3(0.17, 0.24, 0.16), v3(0.35, 0.31, 0.19), 0.065, 0.5);
  bladeInto(b, v3(0.225, 0.3, 0.19), v3(0.285, 0.7, 0.17), 0.045, 0.3);
}

/** Where the collar of a corner's head turns back along the walls, from its middle; and the share of its length that finds room there. */
const BEND = { x: 0.3, share: 0.72 } as const;
/** What a corner does to the pieces on the side `s` of a head that looks out along the diagonal: they turn back an eighth and close up. */
const bent = (s: 1 | -1): THREE.Matrix4 =>
  new THREE.Matrix4().makeTranslation(s * BEND.x, 0, 0).multiply(new THREE.Matrix4().makeRotationY((s * Math.PI) / 4)).multiply(new THREE.Matrix4().makeScale(BEND.share, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(-s * BEND.x, 0, 0));

/** The ground behind the collar, a slab of this outline. */
function groundInto(b: CarvedBuilder, outline: readonly Vec2[]): void {
  const ground = outline.map(([x, y]) => v3(x, y, 0.09));
  b.soot = 0.5;
  b.polygon(ground);
  b.grid([ground, ground.map((p) => p.clone().setZ(0))], { wrapU: true, flat: true, flip: true });
}
const GROUND: readonly Vec2[] = [[0.7, FOOT], [0.7, 0.17], [0.5, 0.31], [0.47, 0.74]];

/** The half shell under the breast: half its width, the height of its upper edge and how far it hangs from there. */
const FAN = { x: 0.17, y: 0.085, h: 0.255 } as const;

/** The collar: a string of beads on the breast between two cuffs, the scrolls and leaves either side, and the fluted half shell that hangs from it. */
function collarInto(b: CarvedBuilder, side: THREE.BufferGeometry, corner: boolean): void {
  if (corner) groundInto(b, [[0.32, FOOT], [0.32, 0.74], [-0.32, 0.74], [-0.32, FOOT]]);
  else groundInto(b, [...GROUND, ...GROUND.map(([x, y]) => [-x, y] as const).reverse()]);
  const breast: readonly (readonly [y: number, half: number, z: number, soot: number])[] = [[0.085, 0.16, 0.17, 0.6], [0.12, 0.175, 0.215, 0.12], [0.21, 0.18, 0.235, 0.03], [0.295, 0.17, 0.2, 0.06], [0.32, 0.15, 0.165, 0.6], [0.35, 0.145, 0.175, 0.1], [0.5, 0.145, 0.2, 0.35]];
  reliefInto(b, breast.map(([y, wide, z], j) => [-1, -0.24, 0, 0.24, 1].map((u) => v3(u * wide, y, Math.abs(u) === 1 ? z - 0.06 : j > 0 && j < 4 ? z + (u === 0 ? 0.025 : -0.03) : z))), (i, j) => (j > 0 && j < 4 && i % 4 !== 0 ? (i === 2 ? 0.1 : 0.7) : (breast[j]?.[3] ?? 0.3)), 0.05);
  for (const s of HANDS) {
    const mirrored = new THREE.Matrix4().makeScale(s, 1, 1);
    b.include(side, corner ? bent(s).multiply(mirrored) : mirrored);
  }
  // It hangs lower than it is wide; its flutes are black between their ribs.
  const turns = Array.from({ length: 9 }, (_, k) => Math.PI + (Math.PI * k) / 8);
  const fan = ([[0, 0.215, 0.215], [0.3, 0.235, 0.22], [0.86, 0.235, 0.2], [1, 0.215, 0.195]] as const).map(([r, rib, hole]) => turns.map((a, k) => v3(FAN.x * r * Math.cos(a), FAN.y + FAN.h * r * Math.sin(a), k % 2 === 0 ? rib : hole)));
  stainedGridInto(b, fan, (k, j) => (j === 3 ? 0.2 : k % 2 === 1 && j > 0 ? 0.4 : 0), { flip: true });
  b.soot = 0.6;
  const rim = [...(fan.at(-1) ?? [])];
  b.grid([rim, rim.map((p) => p.clone().setZ(0.07))], { flip: true });
  b.polygon([...fan.slice(1).map((row) => row[0] ?? v3(0, 0, 0)).reverse(), ...fan.map((row) => row.at(-1) ?? v3(0, 0, 0)), v3(FAN.x, FAN.y, 0.07), v3(-FAN.x, FAN.y, 0.07)]);
}

/**
 * One of the heads. `which` is 0 for a whole one and 1 for a worn one, which has lost a piece of its rim, the tip of a flame and half its bow, and looks a little
 * aside; 2 stands on the corner of a break and looks out along the diagonal (its frame's +Z).
 */
export function antefix(which: number): THREE.BufferGeometry {
  return cached('hunt-antefix', { which }, () => {
    const [worn, corner] = [which === 1, which === 2];
    const b = new CarvedBuilder();
    b.joints = 'none';
    [b.grime, b.under] = [WEATHERED, 0.35];
    const next = seededRandom(1895 + which);
    // The hood keeps the rain off its bowls and the traffic's soot out of them.
    b.under = 0.12;
    shellInto(b, next, worn ? 6 : -1);
    b.under = 0.35;
    const side = new CarvedBuilder();
    side.joints = 'none';
    [side.grime, side.under] = [WEATHERED, 0.35];
    if (corner) groundInto(side, [[0.28, 0], ...GROUND, [0.28, 0.74]]);
    sideInto(side);
    collarInto(b, side.build(), corner);
    for (const s of HANDS) {
      const from = b.vertexCount;
      torchInto(b, s, worn && s === 1);
      if (corner) b.transform(from, bent(s));
    }
    const mark = b.vertexCount;
    faceInto(b, { w: HEAD.w, h: HEAD.h, lean: 0.3, relief: 1, outline: JAW }, SMALL_FACE);
    b.transform(mark, new THREE.Matrix4().makeRotationY(worn ? 0.14 : 0).setPosition(0, HEAD.y, HEAD.z));
    for (const s of HANDS) {
      sheetInto(b, HAIR, ([x, y, z]) => v3(s * x, y, z), next, 0.15);
      if (worn && s === 1) continue;
      // Each loop of the bow is hollow.
      b.soot = (_x, _y, z) => (z > 0.5 ? 1 : 0.03);
      const along = v3(s * 0.95, 0.3, 0).normalize();
      studInto(b, v3(s * 0.088, 1, 0.46), along, new THREE.Vector3().crossVectors(v3(0, 0, 1), along), 0.092, 0.08, 0.05, 5, { sink: 0.035 });
    }
    return b.build();
  });
}
