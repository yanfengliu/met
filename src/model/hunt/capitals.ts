/**
 * The great order's capitals: the columns' own, round, and the pilasters' behind them, flattened against the wall. Their leaves are in ./capital-leaves.ts.
 * Evidence: Epicgenius 2023 (frame 31, square on, 236 px a metre), heights over the leaves' feet: 1.36 m to the abacus's top, which Schneider 2019 (front-axis,
 * zoomed) and Haklai 2012 (main-building) confirm to 4 cm; at each corner two scrolls 0.31 m across, their middles 0.655 m out and 0.96 up, each one band with the
 * stem that springs from a collar: a broad channel between thin rims, wound once about a raised knob; between them two smaller scrolls that turn toward each
 * other over the middle leaf; the bell's lip under a hollow-sided abacus of a leaning face, a thin pale fillet and a round soiled on top; and on
 * each side a flower of eight ragged petals about an S-shaped pistil, darker than the rest. PerpetualTraveler 2022 (entrance-up) for all of it from below.
 */
import * as THREE from 'three';

import { ProfilePen } from '../lib/index.js';
import { seededRandom } from '../lib/organic.js';
import { latheInto } from '../lib/sweep.js';
import { BELL, collarInto, leafInto, LOWER, sheathInto, UPPER } from './capital-leaves.js';
import { CORNER, flowerInto, INNER, scrollInto } from './capital-scrolls.js';
import type { CarvedBuilder } from './carve.js';
import type { Vec2 } from './relief.js';

const X = new THREE.Vector3(1, 0, 0);
const v3 = (x: number, y: number, z: number): THREE.Vector3 => new THREE.Vector3(x, y, z);

/** Height of the great capital from its leaves' feet, on the astragal, to the abacus's top. */
export const CAPITAL_H = 1.36;

/** Turned to its mirror image across the capital's middle. */
const MIRROR = new THREE.Matrix4().makeScale(-1, 1, 1);

/** One side's scrolls with the leaves that sheathe their stems, `front` the plane of the bell's face there: at each corner a scroll turned toward it, and the two small ones. */
function scrollsInto(b: CarvedBuilder, front: number): void {
  const at = (x: number, y: number, z: number): THREE.Vector3 => v3(x, y, front + z);
  for (const s of [1, -1]) {
    const mark = b.vertexCount;
    scrollInto(b, CORNER, new THREE.Matrix4().makeRotationY(-Math.PI / 9).setPosition(0.655, 0.952, front + 0.075));
    scrollInto(b, INNER, new THREE.Matrix4().makeTranslation(0.14, 0.945, front + 0.02).multiply(MIRROR));
    // Out of the collar, up along the stem and over under the scroll, where the tip hangs.
    sheathInto(b, [at(0.262, 0.6, 0.02), at(0.305, 0.69, 0.06), at(0.385, 0.785, 0.1), at(0.485, 0.83, 0.145), at(0.562, 0.812, 0.2), at(0.61, 0.74, 0.215), at(0.608, 0.695, 0.19)], [0.045, 0.055, 0.062, 0.062, 0.052, 0.03, 0.008], v3(0.3, 0.1, 1));
    sheathInto(b, [at(0.238, 0.6, 0.02), at(0.205, 0.71, 0.06), at(0.155, 0.795, 0.09), at(0.085, 0.8, 0.115), at(0.035, 0.755, 0.12)], [0.04, 0.045, 0.045, 0.038, 0.01], v3(0, 0.1, 1));
    if (s < 0) b.transform(mark, MIRROR);
  }
}

/** The abacus's section from its foot: how far out of the plan, height, and soot. */
const ABACUS: readonly (readonly [out: number, y: number, soot: number])[] = [[-0.048, 1.095, 0.6], [0, 1.26, 0.4], [0.002, 1.279, 0.02], [-0.02, 1.283, 0.9], [0.006, 1.292, 0.6], [0.02, 1.322, 0.5], [0.004, 1.352, 0.75], [-0.03, CAPITAL_H, 0.9]];

function abacusInto(b: CarvedBuilder, plan: (out: number, y: number) => THREE.Vector3[]): void {
  const rows = ABACUS.map(([out, y]) => plan(out, y));
  b.soot = (_x, y) => ABACUS.find(([, h]) => y <= h + 1e-6)?.[2] ?? 0.9;
  b.grid(rows, { wrapU: true, flat: true });
  const [low, high] = [rows[0] ?? [], rows.at(-1) ?? []];
  b.planar(low.map((p) => [p.x, p.z] as const).reverse(), [], v3(0, low[0]?.y ?? 0, 0), X, v3(0, 0, 1));
  b.planar(high.map((p) => [p.x, -p.z] as const), [], v3(0, high[0]?.y ?? 0, 0), X, v3(0, 0, -1));
}

// --- The whole capitals ---------------------------------------------------------------------------

/** The stone between the two scrolls that meet at a corner, seen from the side: how far out along the diagonal, and how high. */
const HORN: readonly Vec2[] = [[0.62, 1.0], [0.86, 0.87], [1.0, 0.85], [1.1, 0.93], [1.12, 1.1], [0.62, 1.1]];

/** How far out the abacus's side stands at x, where its corners are cut off: hollow, 0.8 m from the axis at its middle. */
const [CUT_X, SIDE_Z, SPREAD] = [0.83, 0.8, 0.195];

/** The great order's capital on the astragal at y = 0, for a shaft 0.645 m in radius there. Its four sides are worn differently, so that columns turned a quarter from one another differ. */
export function greatCapitalInto(b: CarvedBuilder): void {
  const held = [b.grime, b.under] as const;
  [b.grime, b.under] = [0.06, 0.2];
  const next = seededRandom(1475);
  // The bell is black behind the leaves and in the caves under the corners' scrolls, and clean where it shows beside the small ones.
  b.soot = (_x, y) => (y < 0.02 ? 0.6 : y < 0.81 ? 1 : y < 0.9 ? 0.6 : y < 1.02 ? 0.35 : y < 1.06 ? 0.15 : 0.8);
  latheInto(b, BELL.reduce((pen, [y, r]) => pen.to(r, y), new ProfilePen(0, 0)).to(0, 1.1).close(), { segments: 12, profileCreaseDeg: 50 });
  const worn = (): number => (next() < 0.3 ? 0.3 + 0.7 * next() : 0);
  const lean = (): number => 0.03 * (next() - 0.5);
  for (let k = 0; k < 8; k++) {
    const between = { turn: ((k + 0.5) * Math.PI) / 4 };
    leafInto(b, LOWER, between, { worn: worn(), lean: lean() });
    leafInto(b, UPPER, { turn: (k * Math.PI) / 4 }, { worn: worn(), lean: lean() });
    collarInto(b, between);
  }
  for (let q = 0; q < 4; q++) {
    const mark = b.vertexCount;
    scrollsInto(b, 0.66);
    flowerInto(b, 1.16, 0.82, next, true);
    b.soot = 0.3;
    b.box([-0.02, 0.6, 0.66], [0.02, 1.0, 0.72], ['-z']);
    b.transform(mark, new THREE.Matrix4().makeRotationY((q * Math.PI) / 2));
    // The dark stone between the two scrolls that meet at a corner.
    b.soot = 0.9;
    const horn = b.vertexCount;
    const [near, far] = [-0.045, 0.045].map((x) => HORN.map(([r, y]) => v3(x, y, r)));
    b.grid([near ?? [], far ?? []], { wrapU: true, flat: true, flip: true });
    b.polygon([...(near ?? [])]);
    b.polygon([...(far ?? [])].reverse());
    b.transform(horn, new THREE.Matrix4().makeRotationY(((q + 0.5) * Math.PI) / 2));
  }
  abacusInto(b, (out, y) => [0, 1, 2, 3].flatMap((q) => [-1, -0.55, 0, 0.55, 1].map((u) => {
    const [x, z] = [u * (CUT_X + out), SIDE_Z + SPREAD * u * u + out];
    const [c, n] = [Math.cos((q * Math.PI) / 2), Math.sin((q * Math.PI) / 2)];
    return v3(x * c + z * n, y, z * c - x * n);
  })));
  [b.grime, b.under] = held;
}

/**
 * The great capital flattened against the wall for a pilaster `half` wide each side and standing `front` out: the same leaves, collars and scrolls as on one side of
 * the round one, more simply cut, with a leaf turned to each corner. Origin on the wall's face at the neck.
 */
export function flatCapitalInto(b: CarvedBuilder, half: number, front: number): void {
  const block = (y: number, out: number): THREE.Vector3[] => [v3(-half - out, y, 0), v3(-half - out, y, front + out), v3(half + out, y, front + out), v3(half + out, y, 0)];
  b.soot = (_x, y) => (y < 0.02 ? 0.5 : y < 0.8 ? 1 : 0.4);
  const rows = [block(0, 0), block(0.6, 0.015), block(1.0, 0.07), block(1.1, 0.1)];
  b.grid(rows, { wrapU: true, flat: true });
  b.polygon([...(rows[0] ?? [])].reverse());
  b.polygon(rows.at(-1) ?? []);
  const mark = b.vertexCount;
  const plain = { plain: true } as const;
  for (const s of [-1, 1]) {
    leafInto(b, LOWER, { turn: 0, along: s * 0.24 }, plain);
    leafInto(b, LOWER, { turn: 0, along: s * 0.6 }, plain);
    leafInto(b, UPPER, { turn: 0, along: s * 0.42 }, plain);
    // At a corner the bell's axis would stand back in the block, on the line across it.
    const corner = b.vertexCount;
    leafInto(b, UPPER, { turn: (s * Math.PI) / 4, along: 0 }, plain);
    b.transform(corner, new THREE.Matrix4().makeTranslation(s * (half - 0.645 * Math.SQRT1_2 + 0.02), 0, 0.645 * (1 - Math.SQRT1_2) + 0.02));
    collarInto(b, { turn: 0, along: s * 0.27 });
  }
  leafInto(b, UPPER, { turn: 0, along: 0 }, plain);
  scrollsInto(b, 0.66);
  flowerInto(b, 1.16, 0.82, seededRandom(1476), false);
  // The leaves' and scrolls' places are measured from the round bell's axis; here the bell is flat, its face `front` out.
  b.transform(mark, new THREE.Matrix4().makeTranslation(0, 0, front - 0.645));
  abacusInto(b, (out, y) => [v3(-0.92 - out, y, 0), ...[-1, -0.55, 0, 0.55, 1].map((u) => v3(u * (0.92 + out), y, front + 0.155 + SPREAD * u * u + out)), v3(0.92 + out, y, 0)]);
}
