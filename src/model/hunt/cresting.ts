/**
 * The cresting on the attic: women's heads under scallop shells, with half-moon crescents between them, and over each uncarved block a palmette on a
 * pedestal between two scrolls of acanthus.
 * Evidence: Schneider 2019 (front-axis, zoomed), measured on the attic's plane. A head is 0.34 m wide and 0.5 m tall in the face, under a band of leaves,
 * with a rosette that hangs on the course below; its shell is 1.08 m wide and stands 1.54 m over the course, its flutes spreading from behind the band all
 * round the head to the shoulders, and it arches forward over the brow like a hood, seen from the side at the corners; the hair is parted and lies close;
 * two scrolls and a plain breast make the collar. A crescent is 1.16 m across, a dish with a round knob under each horn and a small festoon between. The
 * palmettes, as wide in their fluted cups as in their leaves, reach Y 28.3. The backs, which no photograph shows, are plain: a guess.
 * Frame of each part: origin at the foot of its middle on the parapet's face, +Z out of the building, +Y up.
 */
import * as THREE from 'three';

import { cached } from '../lib/cache.js';
import { seenAt } from '../lib/shown.js';
import { ProfilePen } from '../lib/index.js';
import { latheInto } from '../lib/sweep.js';
import { CarvedBuilder, studInto } from './carve.js';
import { carvedGridInto, FACE, lensInto, LION, maskInto, ramp, ROUND, stemInto, STRANDS, voluteInto, type Vec2 } from './relief.js';

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const v3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** The dirt over everything that stands on the skyline (Schneider 2019: a third of the clean wall's light where the wall and the heads face the same sky). */
const WEATHERED = 0.4;

/** The middle of the face over the antefix's foot, its half sizes, and how far its plane stands out. */
const HEAD = { y: 0.7, w: 0.175, h: 0.265, z: 0.2, depth: 0.28 } as const;
/** The shell's hub behind the parting, its half-width and height from there, the angle it spreads below the level on each side, and its flutes: three spokes each, a groove and the two sides of a lobe. */
const SHELL = { y: 0.93, rx: 0.54, ry: 0.61, below: 26, flutes: 13 } as const;
const LOBE = [0, 0.28, 0.72] as const;
const SHELL_SPOKES = SHELL.flutes * LOBE.length + 1;
/** Below the shell the block behind the collar, from the left flank round under to the right. */
const BLOCK: readonly Vec2[] = [[-0.5, 0.47], [-0.42, 0.28], [-0.17, 0.14], [0.17, 0.14], [0.42, 0.28], [0.5, 0.47]];
const SPOKES = SHELL_SPOKES + BLOCK.length;

/** Spoke `k` of the shell: its angle about the hub, and whether it lies in a groove. */
function flute(k: number): { a: number; groove: boolean } {
  const j = k % LOBE.length;
  const span = ((180 + 2 * SHELL.below) / SHELL.flutes) * (Math.floor(k / LOBE.length) + (LOBE[j] ?? 0));
  return { a: ((span - SHELL.below) * Math.PI) / 180, groove: j === 0 };
}

/** The antefix behind its mask, at spoke `k` and `t` from its middle to its rim: a fluted hood above, a plain block below. */
function antefixFace(k: number, t: number): THREE.Vector3 {
  if (t === 0) return v3(0, HEAD.y, 0.1);
  if (k >= SHELL_SPOKES) {
    const [x, y] = BLOCK[k - SHELL_SPOKES] ?? [0, 0];
    return v3(x * t, HEAD.y + (y - HEAD.y) * t, t < 0.5 ? 0.13 : t < 1 ? 0.15 : 0.05);
  }
  const { a, groove } = flute(k);
  const up = Math.max(0, Math.sin(a));
  const reach = (t < 0.5 ? 0.28 : t < 1 ? 0.68 : 1) * (groove && t === 1 ? 0.97 : 1);
  const hood = 0.1 + 0.32 * up;
  const z = 0.18 + (t < 0.5 ? 0 : t < 1 ? 0.42 * hood + (groove ? -0.045 : 0.03) : hood + (groove ? -0.035 : 0.01));
  return v3(SHELL.rx * reach * Math.cos(a), SHELL.y + SHELL.ry * reach * Math.sin(a), z);
}

/** The mask is 0.38 m wide and never nearer a visitor than 25 m: it leaves out the levels between lip and chin, under the nose and over the eye. */
const SMALL_FACE = FACE.filter((_, k) => k !== 2 && k !== 6 && k !== 10);

/** The neck and breast: rounder than deep. */
const NECK: readonly Vec2[] = ROUND.map(([u, w]) => [u, 0.7 * w]);

/** A lock's stations: where it runs and how thick it is. */
type Lock = readonly (readonly [number, number, number, number])[];
/** The hair, rolled back from the parting over the temple to a curl by the cheek; the band of leaves over it, from its middle to the ear; and the collar's strap from the neck to the shoulder's scroll. */
const HAIR: Lock = [[-0.01, 0.98, 0.33, 0.065], [0.085, 0.965, 0.36, 0.085], [0.17, 0.9, 0.35, 0.095], [0.228, 0.79, 0.31, 0.09], [0.255, 0.66, 0.27, 0.08], [0.31, 0.55, 0.23, 0.06]];
const BAND: Lock = [[-0.02, 1.07, 0.32, 0.075], [0.07, 1.07, 0.32, 0.055], [0.15, 1.045, 0.3, 0.075], [0.23, 0.985, 0.27, 0.055], [0.3, 0.9, 0.24, 0.075], [0.34, 0.8, 0.2, 0.045]];
const STRAP: Lock = [[0.1, 0.48, 0.17, 0.07], [0.17, 0.37, 0.18, 0.085], [0.26, 0.3, 0.17, 0.08], [0.34, 0.27, 0.15, 0.05]];

function lockInto(b: CarvedBuilder, lock: Lock, s: 1 | -1): void {
  stemInto(b, lock.map(([x, y, z]) => v3(s * x, y, z)), (k) => lock[k]?.[3] ?? 0.05, STRANDS);
}

/** A flower's section from its eye out, in shares of its radius and height; its petals rise between the grooves that part them. */
const FLOWER: readonly (readonly [t: number, petal: number, groove: number])[] = [[0, 0.8, 0.8], [0.36, 0.32, 0.28], [0.72, 1, 0.55], [1, 0.45, 0.2]];

/** A flower of `petals` round an eye, seen from +Z, `r` in radius about (x, y), standing `h` from `z0`. */
export function rosetteInto(b: CarvedBuilder, x: number, y: number, z0: number, r: number, h: number, petals: number, backShows = false): void {
  lensInto(b, 2 * petals, FLOWER.slice(1).map(([t]) => t), (k, t) => {
    const a = (Math.PI * k) / petals + Math.PI / 2;
    const groove = k % 2 === 1;
    const level = FLOWER.find(([u]) => u === t);
    const q = r * t * (groove && t === 1 ? 0.86 : 1);
    return v3(x + q * Math.cos(a), y + q * Math.sin(a), z0 + h * (level?.[groove ? 2 : 1] ?? 0));
  }, z0 - 0.02, { backShows });
}

/** One antefix: a head under its shell. */
export function antefix(): THREE.BufferGeometry {
  return cached('hunt-antefix', {}, () => {
    const b = new CarvedBuilder();
    b.joints = 'none';
    [b.grime, b.under] = [WEATHERED, 0.3];
    lensInto(b, SPOKES, [0.74, 1], antefixFace, { rings: [], at: (k, t) => {
      const p = antefixFace(k, 1);
      return t === 0 ? v3(0, HEAD.y + 0.1, -0.24) : v3(p.x, p.y, k < SHELL_SPOKES ? p.z - 0.1 : 0);
    } }, { soot: 0.2, gain: 1.3 });
    maskInto(b, SMALL_FACE, HEAD.w, HEAD.h, HEAD.depth, new THREE.Matrix4().makeTranslation(0, HEAD.y, HEAD.z));
    // Neck and breast.
    stemInto(b, [v3(0, 0.5, 0.24), v3(0, 0.36, 0.2), v3(0, 0.23, 0.15), v3(0, 0.13, 0.06)], (k) => [0.105, 0.115, 0.19, 0.23][k] ?? 0.1, NECK);
    for (const s of [1, -1] as const) {
      lockInto(b, HAIR, s);
      lockInto(b, BAND, s);
      lockInto(b, STRAP, s);
      // A curl by the cheek, the shoulder's scroll, and a larger one at the foot.
      voluteInto(b, s * 0.41, 0.46, 0.15, 0.1, 0.1, s, { spokes: 8, start: Math.PI / 2, backShows: true });
      voluteInto(b, s * 0.34, 0.19, 0.15, 0.125, 0.1, s, { spokes: 8, start: Math.PI / 2, backShows: true });
      voluteInto(b, s * 0.6, 0.14, 0.04, 0.145, 0.11, s === 1 ? -1 : 1, { spokes: 8, start: Math.PI / 2, backShows: true });
    }
    b.soot = 0.05;
    // The jewel on the band, and the rosette that hangs over the course below.
    studInto(b, v3(0, 1.1, 0.34), X, Y, 0.085, 0.1, 0.13, 8, { sink: 0.06, lean: 0.8, backShows: true });
    rosetteInto(b, 0, -0.06, 0.09, 0.175, 0.13, 6, true);
    // Seen from the top of the front steps, twenty metres below, like all that follows.
    return seenAt(b.build(), { eyes: -20.5, out: 5.6, wall: true });
  });
}

/** The same head for a skyline nobody sees from nearer than the wings' roofs: a hood of eight broad flutes, the face and the breast, at `x` along the cresting. */
function farHeadInto(b: CarvedBuilder, x: number): void {
  const [flutes, foot] = [8, [[-0.46, 0.2], [0, 0.13], [0.46, 0.2]] as readonly Vec2[]];
  const mark = b.vertexCount;
  lensInto(b, flutes + 1 + foot.length, [0.55, 1], (k, t) => {
    if (t === 0) return v3(0, HEAD.y, 0.1);
    const low = foot[k - flutes - 1];
    if (low !== undefined) return v3(low[0] * t, HEAD.y + (low[1] - HEAD.y) * t, t < 1 ? 0.14 : 0.05);
    const a = ((-SHELL.below + ((180 + 2 * SHELL.below) * k) / flutes) * Math.PI) / 180;
    const reach = (t < 1 ? 0.6 : 1) * (k % 2 === 1 && t === 1 ? 0.95 : 1);
    const hood = 0.1 + 0.32 * Math.max(0, Math.sin(a));
    return v3(SHELL.rx * reach * Math.cos(a), SHELL.y + SHELL.ry * reach * Math.sin(a), 0.18 + hood * (t < 1 ? 0.42 : 1) + (k % 2 === 1 ? -0.04 : 0.02));
  }, -0.1, { soot: 0.2, gain: 1.3 });
  const round = (cx: number, cy: number, rx: number, ry: number, z0: number, h: number, spokes: number): void => {
    lensInto(b, spokes, [0.7, 1], (k, t) => {
      const a = (2 * Math.PI * (k + 0.5)) / spokes;
      return v3(cx + rx * t * Math.cos(a), cy + ry * t * Math.sin(a), z0 + h * (t === 0 ? 1 : t < 1 ? 0.75 : 0));
    }, z0 - 0.02);
  };
  round(0, HEAD.y, 0.2, 0.29, 0.2, 0.26, 7);
  round(0, 0.3, 0.33, 0.2, 0.1, 0.13, 6);
  b.transform(mark, new THREE.Matrix4().makeTranslation(x, 0, 0));
}

/** Half the width of a crescent, and its height. */
const CRESCENT = { half: 0.58, h: 0.74 } as const;

/** The half moon itself, its horns up round a sunk dish: `section` from its middle out, [radius, how far it stands], over `columns` faces from horn to horn. */
function moonInto(b: CarvedBuilder, section: readonly Vec2[], columns: number): void {
  // From the left horn round under to the right.
  const rows = section.map(([r, z]) => Array.from({ length: columns + 1 }, (_, i) => {
    const a = Math.PI + (Math.PI * i) / columns;
    return v3(r * Math.cos(a), CRESCENT.h + r * Math.sin(a) * 1.2, z);
  }));
  carvedGridInto(b, rows, { flip: true });
  const edge = [...(rows.at(-1) ?? []), ...rows.slice(0, -1).map((row) => row.at(-1) ?? v3(0, 0, 0)).reverse(), ...rows.slice(1, -1).map((row) => row[0] ?? v3(0, 0, 0))];
  const floor = edge.map((p) => p.clone().setZ(-0.02));
  carvedGridInto(b, [edge, floor], { wrapU: true, flip: true, gain: 0 });
  const held = b.soot;
  b.soot = 0.1;
  b.planar(rows.at(-1)?.map((p) => [-p.x, p.y] as const).reverse() ?? [], [], v3(0, 0, -0.02), v3(-1, 0, 0), Y);
  b.soot = held;
}

/** One crescent between two heads: the half moon and a wound knob inside each horn. */
export function crescent(): THREE.BufferGeometry {
  return cached('hunt-crescent', {}, () => {
    const b = new CarvedBuilder();
    b.joints = 'none';
    [b.grime, b.under] = [WEATHERED, 0.3];
    const { half, h } = CRESCENT;
    moonInto(b, [[0, 0.02], [0.17, 0.02], [0.2, 0.09], [0.27, 0.1], [0.3, 0.03], [0.39, 0.03], [0.42, 0.12], [0.5, 0.15], [half, 0.08]], 10);
    b.soot = 0.1;
    for (const s of [-1, 1] as const) {
      voluteInto(b, s * 0.37, h - 0.19, 0.08, 0.11, 0.1, s, { start: Math.PI / 2, backShows: true });
    }
    return seenAt(b.build(), { eyes: -20.5, out: 6, wall: true });
  });
}

/**
 * The cresting along the pavilion's flanks: `heads` heads `pitch` apart about the origin on the course's face, and a crescent between each two, `behind` them on the
 * parapet's. Nobody comes nearer to it than the wings' roofs, so each is a few dozen faces.
 */
export function flankCrestingInto(b: CarvedBuilder, heads: number, pitch: number, behind: number): void {
  const held = { joints: b.joints, grime: b.grime, under: b.under };
  b.joints = 'none';
  [b.grime, b.under] = [WEATHERED, 0.3];
  for (let k = 0; k < heads; k += 1) farHeadInto(b, (k - (heads - 1) / 2) * pitch);
  for (let k = 0; k + 1 < heads; k += 1) {
    const mark = b.vertexCount;
    moonInto(b, [[0, 0.02], [0.24, 0.08], [0.38, 0.03], [CRESCENT.half, 0.14]], 6);
    b.transform(mark, new THREE.Matrix4().makeTranslation((k - heads / 2 + 1) * pitch, 0, -behind));
  }
  Object.assign(b, held);
}

/** An elongated leaf from `a` to `c` in the plane of constant z, `w` in half-width, standing `h` out. */
function leafInto(b: CarvedBuilder, a: Vec2, c: Vec2, z: number, w: number, h: number, sides = 6): void {
  const [dx, dy] = [c[0] - a[0], c[1] - a[1]];
  const length = Math.hypot(dx, dy);
  studInto(b, v3((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, z), v3(dx / length, dy / length, 0), v3(-dy / length, dx / length, 0), length / 2, w, h, sides, { sink: 0.03 });
}

/** The palmette over each block: a pointed oval holding curled leaves, on a fluted cup and a flared foot, with a scrolled arm each side. Its plinth goes down 0.36 m to the pedestal. */
function palmetteInto(b: CarvedBuilder): void {
  const [cy, w, h] = [0.86, 0.39, 0.53];
  const spokes = 24;
  // A pointed oval: its crown comes to a blunt point, its foot is round.
  const rim = (k: number, t: number): Vec2 => {
    const a = (2 * Math.PI * k) / spokes - Math.PI / 2;
    const y = Math.sin(a);
    return [t * w * Math.cos(a) * (1 - 0.24 * ramp(0.1, 1, y)), cy + t * h * y];
  };
  const [field, lip, edge] = [0.84, 0.9, 1];
  lensInto(b, spokes, [field, lip, edge], (k, t) => v3(...rim(k, t), t <= field ? 0.03 : t === lip ? 0.17 : 0.13), { rings: [0.55], at: (k, t) => v3(...rim(k, t), t === edge ? -0.1 : t === 0 ? -0.24 : -0.2) });
  // The field, sunk behind the lip, never rinses clean.
  lensInto(b, spokes, [1], (k, t) => v3(...rim(k, 0.82 * t), 0.036), 0, { soot: 0.55, gain: 0 });
  // On it a palmette: a tall leaf in the middle and three pairs that spring from its root and curl over.
  b.soot = 0.05;
  leafInto(b, [0, cy - 0.12], [0, cy + 0.4], 0.04, 0.075, 0.12);
  studInto(b, v3(0, cy - 0.22, 0.03), X, Y, 0.09, 0.08, 0.13, 8, { sink: 0.02 });
  for (const s of [-1, 1]) {
    for (const [x, y, r] of [[0.25, -0.16, 0.055], [0.27, 0.06, 0.065], [0.16, 0.24, 0.06]] as const) {
      leafInto(b, [s * 0.05, cy - 0.3 + 0.3 * (y + 0.16)], [s * x, cy + y], 0.04, 0.06, 0.1);
      studInto(b, v3(s * (x - 0.035), cy + y + 0.02, 0.03), X, Y, r * 1.2, r * 1.2, 0.13, 7, { sink: 0.02 });
    }
  }
  // The foot: a plinth, a flare, and a cup fluted like a flower's.
  b.soot = 0.1;
  b.box([-0.4, -0.36, -0.3], [0.4, 0.06, 0.3]);
  const cup: readonly Vec2[] = [[0.05, 0.38], [0.12, 0.35], [0.24, 0.335], [0.44, 0.345], [0.58, 0.375]];
  const sides = 18;
  const ring = (y: number, r: number, cut: number): THREE.Vector3[] => Array.from({ length: sides }, (_, i) => {
    const a = (2 * Math.PI * i) / sides;
    const q = r * (1 - (i % 2 === 1 ? cut : 0));
    return v3(q * Math.cos(a), y, -0.7 * q * Math.sin(a));
  });
  const rows = cup.map(([y, r], j) => ring(y, r, j === 0 ? 0 : 0.2));
  carvedGridInto(b, [ring(0.05, 0, 0), ...rows, ring(0.6, 0, 0)], { wrapU: true, gain: 1.6 });
  for (const s of [-1, 1] as const) {
    stemInto(b, [v3(s * 0.3, 0.3, 0.05), v3(s * 0.41, 0.37, 0.06), v3(s * 0.52, 0.39, 0.06), v3(s * 0.58, 0.34, 0.06)], (k) => [0.085, 0.075, 0.07, 0.06][k] ?? 0.06, ROUND);
    voluteInto(b, s * 0.56, 0.35, 0.02, 0.1, 0.13, s, { start: 0, backShows: true });
  }
}

/** The acanthus scroll beside the pedestal, for the side `s`: one stem leaves the corner head's foot, runs under, climbs by the pedestal, rolls back over and winds into a rosette, throwing leaves outward. */
function wingInto(b: CarvedBuilder, s: 1 | -1): void {
  const at = (x: number, y: number, z: number): THREE.Vector3 => v3(s * x, y, z);
  const [cx, cy] = [1.6, 0.4];
  // Wider than it is high (front-axis: 0.85 by 0.65 m).
  const turn = (a: number, r: number): Vec2 => [cx + 1.12 * r * Math.cos(a), cy + 0.86 * r * Math.sin(a)];
  // From the foot under the middle, up by the pedestal, over the top, down on the head's side and in: one turn and a quarter.
  const stations = 17;
  const wind = Array.from({ length: stations }, (_, k): Vec2 => {
    const t = k / (stations - 1);
    return turn(-1.25 - t * 2.55 * Math.PI, 0.36 - 0.18 * t);
  });
  const path = [at(2.5, 0.16, 0.05), at(2.28, 0.09, 0.07), at(2.0, 0.055, 0.08), ...wind.map(([x, y], k) => at(x, y, 0.09 + 0.02 * Math.sin(k)))];
  stemInto(b, path, (k) => (0.115 - 0.0024 * k) * (k % 2 === 0 ? 1.06 : 0.94), STRANDS);
  rosetteInto(b, s * cx, cy, 0.05, 0.13, 0.16, 5);
  // Acanthus: leaves cut from the outside of the turn, their tips along the wind, and one that climbs by the pedestal to a smooth ball.
  const mirrored = (a: number): number => (s === 1 ? a : Math.PI - a);
  const sprout = (a: number, size: number): void => {
    const [x, y] = turn(a, 0.34);
    frondInto(b, [s * x, y], mirrored(a - 0.95), size, 3, 0.06, 0.8);
  };
  for (const [a, size] of [[-1.9, 0.25], [-3.2, 0.27], [1.7, 0.27], [0.5, 0.28]] as const) sprout(a, size);
  frondInto(b, [s * 0.88, 0.0], mirrored(Math.PI / 2 - 0.1), 0.46, 7, 0.07, 0.84);
  frondInto(b, [s * 0.82, 0.36], mirrored(Math.PI / 2 + 0.1), 0.42, 7, 0.1, 0.84);
  b.soot = 0.04;
  const ball = b.vertexCount;
  latheInto(b, new ProfilePen(0, -0.19).half(0, 0.38, 0.19, 4).close(), { segments: 8, profileCreaseDeg: 50 });
  b.transform(ball, new THREE.Matrix4().makeTranslation(s * 0.77, 0.88, 0.02));
  // A second volute stands behind the corner head's cheek.
  voluteInto(b, s * 2.24, 0.74, 0.0, 0.24, 0.17, s === 1 ? -1 : 1, { spokes: 10, start: 0, backShows: true });
  // A palm of seven leaves stands on the scroll's shoulder.
  frondInto(b, [s * 1.2, 0.74], Math.PI / 2, 0.53, 7, 0.06, 0.68);
}

/** A leaf cut into an odd number of lobes to the share `cut` of their length, from its foot along the direction `angle`, longest in the middle, both faces alike, its midplane at `z`. */
function frondInto(b: CarvedBuilder, foot: Vec2, angle: number, length: number, lobes: number, z: number, cut: number): void {
  const points = 2 * lobes - 1;
  const [c, q] = [Math.cos(angle), Math.sin(angle)];
  const outline: readonly Vec2[] = [[-0.03, -0.1], [-0.03, 0.1], ...Array.from({ length: points }, (_, k): Vec2 => {
    const a = (1.25 * Math.PI * (k - (points - 1) / 2)) / points;
    const r = (0.6 + 0.4 * Math.cos(a)) * (k % 2 === 0 ? 1 : cut);
    return [r * Math.cos(a), r * Math.sin(a)];
  })];
  // The outline runs counter-clockwise from the foot's right corner.
  const [right, left, ...tips] = outline;
  const ring = [right ?? [0, 0], ...tips, left ?? [0, 0]];
  const at = (side: 1 | -1) => (k: number, t: number): THREE.Vector3 => {
    const [x, y] = ring[k] ?? [0, 0];
    const crest = k % 2 === 1;
    return v3(foot[0] + length * t * (x * c - y * q), foot[1] + length * t * (x * q + y * c), z + side * length * (t === 1 ? 0.03 : crest ? 0.24 : 0.08));
  };
  lensInto(b, ring.length, [0.6, 1], at(1), { rings: [], at: at(-1) });
}

/**
 * What crowns each uncarved block: the palmette on the block's pedestal and a scroll either side of it on the cresting's course. Origin on that course's
 * face at the pair's centre; `foot` is where the palmette's cup starts, up and out from there.
 */
export function blockCrown(foot: Vec2): THREE.BufferGeometry {
  return cached('hunt-block-crown', { foot }, () => {
    const b = new CarvedBuilder();
    b.joints = 'none';
    [b.grime, b.under] = [WEATHERED, 0.3];
    palmetteInto(b);
    b.transform(0, new THREE.Matrix4().makeTranslation(0, foot[0], foot[1]));
    wingInto(b, 1);
    wingInto(b, -1);
    return seenAt(b.build(), { eyes: -20.5, out: 4.5, wall: true });
  });
}

/** A lion's head on the cornice's gutter, 0.56 m wide and 0.7 m tall: an open jaw, heavy brows and a mane of pointed tufts. Origin at its middle. */
export function lionHead(): THREE.BufferGeometry {
  return cached('hunt-lion', {}, () => {
    const b = new CarvedBuilder();
    b.joints = 'none';
    [b.grime, b.under] = [WEATHERED, 0.45];
    // The mane: two rows of tufts, each groove of one behind a tuft of the other.
    lensInto(b, 18, [0.6, 0.82, 1], (k, t) => {
      const a = (2 * Math.PI * k) / 18 - Math.PI / 2;
      const tuft = (k % 2 === 0 ? 1 : -1) * (t === 0.82 ? -1 : 1);
      const r = t * (t < 0.7 ? 1 : 1 + 0.05 * tuft);
      return v3(0.3 * r * Math.cos(a), 0.02 + 0.36 * r * Math.sin(a), t === 0 ? 0.1 : (t < 0.7 ? 0.24 : t < 1 ? 0.18 : 0.02) + 0.035 * tuft);
    }, -0.12, { backShows: true });
    maskInto(b, LION, 0.19, 0.24, 0.31, new THREE.Matrix4().makeTranslation(0, -0.02, 0.12));
    b.soot = 0.05;
    // Round ears in the mane.
    for (const s of [-1, 1]) studInto(b, v3(s * 0.17, 0.22, 0.24), v3(0.94, 0, -s * 0.34), Y, 0.055, 0.06, 0.05, 6, { sink: 0.06, backShows: true });
    // Twelve metres over the same eyes.
    return seenAt(b.build(), { eyes: -12, out: 4, wall: true });
  });
}
