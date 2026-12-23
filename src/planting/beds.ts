/**
 * The planting beds along the museum's front: mixed low shrubs in stretches of one length, set down one after another. Hałun 2023 and Schneider 2019
 * (docs/research/exterior-images.md) show them loose and about knee to hip high, yellow-green and reddish, with a low hedge at the front by 2019; which plant
 * stands where, and the azaleas' late-spring flowers, are choices. The leaves are drawn like the trees' (./leaf-layer.ts); the model holds a plain
 * dark mass of lumps for the shadows and the walls of leaves' insides.
 * A stretch's own frame: +X along the front, +Z toward the avenue, y = 0 on the soil.
 */
import { Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import { seeded } from '../model/site/random.js';
import type { Clump } from './branches.js';
import { CARD_INDICES, CardWriter, Shade } from './crown.js';
import type { CrownMesh, Rgb } from './crown.js';
import { cellUv } from './leaf-atlas.js';
import type { CellName } from './leaf-atlas.js';
import { massOf } from './wood.js';

/** One stretch's length along the front and its depth, metres. */
export const STRETCH = 5.4;
const DEPTH = 2.8;

interface Kind {
  readonly cell: CellName;
  /** Sprays on a shrub a metre across. */
  readonly sprays: number;
  readonly size: number;
  readonly inner: Rgb;
  readonly outer: Rgb;
  /** The share of the outer sprays that are flowers, and their colours. */
  readonly bloom?: { readonly share: number; readonly colours: readonly Rgb[] };
}

const PINK: Rgb = [0.58, 0.075, 0.24];
const WHITE: Rgb = [0.7, 0.69, 0.62];
const CORAL: Rgb = [0.66, 0.17, 0.11];

const KINDS = {
  /** The back row: loose evergreens, their new leaves bronze. */
  holly: { cell: 'box', sprays: 230, size: 0.38, inner: [0.022, 0.045, 0.014], outer: [0.075, 0.105, 0.028] },
  bronze: { cell: 'box', sprays: 220, size: 0.36, inner: [0.035, 0.045, 0.018], outer: [0.17, 0.095, 0.045] },
  gold: { cell: 'leaves', sprays: 260, size: 0.4, inner: [0.05, 0.075, 0.018], outer: [0.2, 0.235, 0.05] },
  pink: { cell: 'box', sprays: 210, size: 0.34, inner: [0.026, 0.05, 0.015], outer: [0.07, 0.115, 0.028], bloom: { share: 0.62, colours: [PINK, PINK, [0.68, 0.2, 0.36]] } },
  white: { cell: 'box', sprays: 210, size: 0.34, inner: [0.026, 0.05, 0.015], outer: [0.075, 0.125, 0.03], bloom: { share: 0.5, colours: [WHITE, WHITE, [0.7, 0.6, 0.55]] } },
  coral: { cell: 'box', sprays: 210, size: 0.34, inner: [0.026, 0.05, 0.015], outer: [0.07, 0.12, 0.03], bloom: { share: 0.45, colours: [CORAL, [0.7, 0.28, 0.16]] } },
  /** The front row: low box, clipped a little uneven. */
  box: { cell: 'box', sprays: 330, size: 0.24, inner: [0.024, 0.052, 0.013], outer: [0.08, 0.15, 0.03] },
} as const satisfies Readonly<Record<string, Kind>>;

interface Shrub {
  readonly kind: keyof typeof KINDS;
  readonly x: number;
  readonly z: number;
  /** Half its width, and its height. */
  readonly r: number;
  readonly h: number;
}

/** A row of one stretch: shrubs of these kinds end to end, a little out of line. */
function row(random: () => number, kinds: readonly (keyof typeof KINDS)[], z: number, count: number, r: number, h: number): Shrub[] {
  return Array.from({ length: count }, (_, k) => ({
    kind: kinds[k % kinds.length] ?? 'holly',
    x: ((k + 0.5) / count - 0.5) * STRETCH + (random() - 0.5) * 0.16,
    z: z + (random() - 0.5) * 0.14,
    r: r * (0.9 + 0.24 * random()),
    h: h * (0.84 + 0.32 * random()),
  }));
}

/** Two full stretches, and one for the foot of a magnolia, low all over. */
const SHRUBS: readonly (readonly Shrub[])[] = [71, 72, 73].map((seed, k) => {
  const random = seeded(seed);
  const front = row(random, ['box'], 1.08, 9, 0.35, 0.47);
  if (k === 2) return [...front, ...row(random, ['box', 'gold', 'box', 'white'], 0.36, 6, 0.42, 0.42), ...row(random, ['box', 'pink', 'box'], -0.4, 6, 0.44, 0.45), ...row(random, ['box', 'gold'], -1.05, 6, 0.44, 0.5)];
  const [middle, back] = k === 0 ? [['pink', 'pink', 'white', 'gold', 'pink'], ['holly', 'bronze', 'holly', 'gold']] as const : [['white', 'coral', 'coral', 'white', 'bronze'], ['holly', 'holly', 'gold', 'bronze']] as const;
  return [...front, ...row(random, middle, 0.2, 5, 0.56, 0.68), ...row(random, back, -0.82, 4, 0.7, 1.02)];
});
/** Which stretch is the low one. */
export const LOW_STRETCH = 2;

interface Spray {
  readonly at: Vector3;
  readonly out: Vector3;
  readonly kind: Kind;
  readonly flower: Rgb | null;
  readonly shade: number;
}

function sprays(shrubs: readonly Shrub[], random: () => number): Spray[] {
  const list: Spray[] = [];
  shrubs.forEach((shrub, n) => {
    const kind: Kind = KINDS[shrub.kind];
    const count = Math.round(kind.sprays * shrub.r * 2 * (0.55 + 0.45 * shrub.h));
    const light = 0.82 + 0.36 * random();
    for (let k = 0; k < count; k += 1) {
      const up = 1.12 * random() - 0.12;
      const turn = random() * Math.PI * 2;
      const side = Math.sqrt(Math.max(0, 1 - up * up));
      const out = new Vector3(side * Math.cos(turn), up, side * Math.sin(turn));
      // Lumps, so that no shrub is a ball.
      const lump = 0.88 + 0.13 * Math.sin(3 * turn + 1.7 * n) * side + 0.1 * Math.sin(5 * turn + 4 * up + n);
      const deep = k % 3 === 0 ? 0.76 : 0.88 + 0.18 * random();
      const at = new Vector3(shrub.x + out.x * shrub.r * lump * deep, Math.max(0.05, out.y * shrub.h * lump * deep), shrub.z + out.z * shrub.r * lump * deep);
      if (Math.abs(at.z) > DEPTH / 2 + 0.04) at.z = Math.sign(at.z) * (DEPTH / 2 + 0.04);
      // Not inside a neighbour.
      if (shrubs.some((o, i) => i !== n && Math.hypot((at.x - o.x) / o.r, at.y / o.h, (at.z - o.z) / o.r) < 0.7)) continue;
      const { bloom } = kind;
      const flower = bloom !== undefined && deep > 0.8 && up > -0.02 && random() < bloom.share ? (bloom.colours[Math.floor(random() * bloom.colours.length)] ?? null) : null;
      list.push({ at, out, kind, flower, shade: light });
    }
  });
  // Shuffled, so that any first part of them is the whole bed, thinner.
  return list.map((s) => ({ s, key: random() })).sort((a, b) => a.key - b.key).map((e) => e.s);
}

function leavesOf(shrubs: readonly Shrub[], seed: number): CrownMesh {
  const random = seeded(seed * 7919 + 3);
  const list = sprays(shrubs, random);
  const places = new Float32Array(list.flatMap((s) => s.at.toArray()));
  const shade = new Shade(places, list.length, 0.05);
  const writer = new CardWriter(list.length * 6, list.length * CARD_INDICES);
  const [d, side, face, lean, shell] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()];
  list.forEach((s, k) => {
    const sky = shade.at(s.at.x, s.at.y, s.at.z, lean);
    // A spray leans out and up; its face looks the way the shrub's side does.
    face.copy(s.out).addScaledVector(lean, 0.25);
    face.x += (random() - 0.5) * 1.1;
    face.y += (random() - 0.5) * 1.1;
    face.z += (random() - 0.5) * 1.1;
    // Two shoots in five stand up, or the top of a shrub would be a flat fan.
    const upright = random() < 0.4;
    if (upright) face.y *= 0.2;
    face.normalize();
    d.set(random() - 0.5, 0.75 + random() * 0.5, random() - 0.5);
    if (upright) {
      d.x += 0.7 * s.out.x;
      d.z += 0.7 * s.out.z;
    }
    d.addScaledVector(face, -d.dot(face));
    if (d.lengthSq() < 0.05) d.set(face.z, 0, -face.x);
    d.normalize();
    side.crossVectors(d, face);
    shell.copy(s.out).multiplyScalar(0.7).addScaledVector(lean, 0.6).normalize();
    const { kind, flower } = s;
    const size = (flower === null ? kind.size : 0.26) * (0.8 + 0.45 * random());
    const cell = cellUv(flower === null ? kind.cell : 'flowers');
    const fresh = Math.min(1, Math.max(0, (sky - 0.3) * 1.7 + (random() - 0.5) * 0.45));
    const gain = s.shade * (0.86 + 0.28 * random());
    const tint: Rgb = flower === null
      ? [0, 1, 2].map((c) => ((kind.inner[c] ?? 0) + ((kind.outer[c] ?? 0) - (kind.inner[c] ?? 0)) * fresh) * gain) as unknown as Rgb
      : [flower[0] * gain, flower[1] * gain, flower[2] * gain];
    writer.card(s.at.clone().addScaledVector(face, flower === null ? 0 : 0.03), d, side, face, size, size / 2, -0.12 * size, -0.1 * size, -0.5 * size, shell, cell, random() < 0.5, (k + 0.5) / list.length, sky, random(), tint);
  });
  return writer.build(list.length);
}

/** How many stretches there are. */
export const STRETCHES = SHRUBS.length;

/** Stretch k's leaves. */
export const stretchLeaves = (k: number): CrownMesh => leavesOf(SHRUBS[k] ?? [], 71 + k);

/** Stretch k's plain dark mass, for the model. */
export function stretchMass(k: number): BufferGeometry {
  const clumps: Clump[] = (SHRUBS[k] ?? []).map(({ x, z, r, h }) => ({ x, y: h * 0.42, z, r: Math.max(r, h * 0.62) }));
  return massOf(clumps, 171 + k, { fill: 0.8, flat: 0.78 });
}
