/**
 * What of a tree stands in the model itself: its stem and limbs, closed tubes a walker stops at, and a plain mass of lumps where its leaves gather. The mass
 * casts the crown's shade, with the gaps between its clumps; it is drawn in place of the leaves where the leaf layer is not (./presence.ts) and as the dark
 * inside of far crowns. One mesh of each per shape, shared by every tree of it.
 */
import { BufferAttribute, BufferGeometry, Vector3 } from 'three';

import { MeshBuilder } from '../model/lib/builder.js';
import { PIXEL } from '../model/lib/thin.js';
import { seeded } from '../model/site/random.js';
import { limbs } from './branches.js';
import type { Branches, Clump } from './branches.js';
import { FRAY_PATCHES, SHADE_TILE, frayUv } from './shade-tile.js';

/** The smallest tree against its shape (../model/site/park-trees.ts), and how near an eye 1.6 m over the ground comes to a limb. */
const SMALLEST = 0.7;
const NEAREST = 0.5;

/** Facets round a limb of `whole` ones where its radius is `r` metres, `y` over the tree's foot: as few as move its outline, where a flat side comes for a corner, by no more than a pixel for a visitor right under it. */
function facets(whole: number, r: number, y: number): number {
  const pixel = PIXEL * Math.max(NEAREST, SMALLEST * y - 1.6);
  return [3, 4, 5, 6, 7, 8].find((n) => n < whole && SMALLEST * r * (1 - Math.cos(Math.PI / n)) <= pixel) ?? whole;
}

/** Adds the faces between a ring and the one over it to the normals of their corners, for the ring whose normals are given: smooth ones, as the shared builder's grid has them. */
function facesInto(low: readonly Vector3[], high: readonly Vector3[], lowNormals?: readonly Vector3[], highNormals?: readonly Vector3[]): void {
  const [e, f, g] = [new Vector3(), new Vector3(), new Vector3()];
  low.forEach((p, j) => {
    const next = (j + 1) % low.length;
    const [q, r, s] = [low[next] ?? p, high[next] ?? p, high[j] ?? p];
    f.subVectors(r, p);
    e.subVectors(q, p).cross(f);
    g.subVectors(s, p);
    f.cross(g);
    lowNormals?.[j]?.add(e).add(f);
    lowNormals?.[next]?.add(e);
    highNormals?.[next]?.add(e).add(f);
    highNormals?.[j]?.add(f);
  });
}

/** One limb along `path`, closed at both ends, `whole` facets round where it starts and fewer from where no one can tell. */
function limbInto(builder: MeshBuilder, path: readonly Vector3[], radii: readonly number[], whole: number): void {
  const [d, u] = [new Vector3(), new Vector3()];
  let sides = whole;
  const joints = path.map((p, i) => {
    d.copy(path[i + 1] ?? p).sub(path[i - 1] ?? p).normalize();
    if (i === 0) u.crossVectors(Math.abs(d.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0), d).normalize();
    else u.addScaledVector(d, -u.dot(d)).normalize();
    const r = radii[i] ?? 0;
    sides = Math.min(sides, facets(whole, r, p.y));
    return { p, r, u: u.clone(), v: new Vector3().crossVectors(d, u), sides };
  });
  const ringAt = (i: number, many: number): Vector3[] => {
    const joint = joints[i];
    if (joint === undefined) return [];
    return Array.from({ length: many }, (_, j) => {
      const turn = (2 * Math.PI * j) / many;
      return joint.p.clone().addScaledVector(joint.u, joint.r * Math.cos(turn)).addScaledVector(joint.v, joint.r * Math.sin(turn));
    });
  };
  const rings = joints.map((joint, i) => ringAt(i, joint.sides));
  let below: readonly number[] = [];
  rings.forEach((ring, i) => {
    const many = ring.length;
    /** The ring at another joint, with as many corners as this one. */
    const like = (k: number): readonly Vector3[] => (rings[k]?.length === many ? rings[k] : ringAt(k, many));
    const normals = ring.map(() => new Vector3());
    if (i > 0) facesInto(like(i - 1), ring, undefined, normals);
    if (i < rings.length - 1) facesInto(ring, like(i + 1), normals);
    const here = ring.map((q, j) => builder.vertexAt(q, normals[j] ?? q));
    if (i === 0) builder.polygon([...ring].reverse());
    if (i === rings.length - 1) builder.polygon(ring);
    const before = below.length;
    if (before === many) here.forEach((h, j) => { builder.quad(below[j] ?? 0, below[(j + 1) % many] ?? 0, here[(j + 1) % many] ?? 0, h); });
    // Round both rings, each time from the one whose next corner comes first.
    else for (let [a, b] = [0, 0]; before > 0 && (a < before || b < many); ) {
      if (a < before && (a + 1) * many <= (b + 1) * before) {
        builder.triangle(below[a] ?? 0, below[(a + 1) % before] ?? 0, here[b % many] ?? 0);
        a += 1;
      } else {
        builder.triangle(below[a % before] ?? 0, here[(b + 1) % many] ?? 0, here[b] ?? 0);
        b += 1;
      }
    }
    below = here;
  });
}

/** The stem and every limb down to `twig` metres of radius. */
export function woodOf(tree: Branches, twig: number): BufferGeometry {
  const builder = new MeshBuilder();
  const { at, radius } = tree;
  const point = (n: number): Vector3 => new Vector3(at[3 * n] ?? 0, at[3 * n + 1] ?? 0, at[3 * n + 2] ?? 0);
  limbs(tree).forEach((limb, k) => {
    const [, second = 0] = limb.joints;
    if ((radius[second] ?? 0) < twig) return;
    // A limb leaves its parent at its own girth, not at the parent's.
    const own = limb.joints.map((n, i) => (i === 0 && k > 0 ? (radius[second] ?? 0) * 1.12 : (radius[n] ?? 0)));
    let last = own.findIndex((r) => r < twig * 0.75);
    if (last < 0) last = own.length - 1;
    // No limb doubles back on itself: it ends where it would, and its tube folds nowhere.
    for (let i = 1; i < last; i += 1) {
      const [a, b, c] = [point(limb.joints[i - 1] ?? 0), point(limb.joints[i] ?? 0), point(limb.joints[i + 1] ?? 0)];
      if (b.clone().sub(a).normalize().dot(c.sub(b).normalize()) < -0.25) last = i;
    }
    const path: Vector3[] = [];
    const radii: number[] = [];
    for (let i = 0; i <= last; i += 1) {
      const p = point(limb.joints[i] ?? 0);
      const before = path.at(-1);
      const after = limb.joints[i + 1];
      if (before !== undefined && after !== undefined && i > 1 && i < last) {
        // Straight stretches need no joint of their own.
        const bend = p.clone().sub(before).normalize().dot(point(after).sub(p).normalize());
        if (bend > 0.975 && p.distanceTo(before) < 1.3) continue;
      }
      path.push(p);
      radii.push(Math.max(0.008, own[i] ?? 0));
    }
    const thick = own[Math.min(1, last)] ?? 0;
    limbInto(builder, path, radii, thick > 0.1 ? 9 : thick > 0.055 ? 5 : 3);
  });
  return builder.build();
}

interface Ball {
  readonly points: readonly Vector3[];
  readonly faces: readonly number[];
}

/** The twelve corners and twenty faces of an icosahedron, and the same with each face cut in four. */
const [COARSE, FINE] = ((): readonly [Ball, Ball] => {
  const g = (1 + Math.sqrt(5)) / 2;
  const corners = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]].map(([x = 0, y = 0, z = 0]) => new Vector3(x, y, z).normalize());
  const twenty = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  const points = [...corners];
  const middles = new Map<string, number>();
  const middle = (a: number, b: number): number => {
    const key = a < b ? `${String(a)} ${String(b)}` : `${String(b)} ${String(a)}`;
    let at = middles.get(key);
    if (at === undefined) {
      at = points.length;
      points.push((points[a] ?? new Vector3()).clone().add(points[b] ?? new Vector3()).normalize());
      middles.set(key, at);
    }
    return at;
  };
  const faces: number[] = [];
  for (let k = 0; k < twenty.length; k += 3) {
    const [a = 0, b = 0, c = 0] = twenty.slice(k, k + 3);
    const ab = middle(a, b);
    const bc = middle(b, c);
    const ca = middle(c, a);
    faces.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
  }
  return [{ points: corners, faces: twenty }, { points, faces }];
})();

export interface MassShape {
  /** The lumps' size against the clumps the leaves gather in. */
  readonly fill: number;
  /** Their height against their width. */
  readonly flat: number;
  /** Lumps of 80 faces in place of 20: for a mass that shows near by. */
  readonly fine?: boolean;
  /** Clumps go two to a lump: for close crowns of many. */
  readonly paired?: boolean;
  /** Every face stands loose, as a bough's own spray does, with a ragged outline, so that the shade has no straight edge: for lumps that leaves hide. */
  readonly frayed?: boolean;
  /** More lumps, where no clump of leaves is: the heart of a dense crown, round its stem. */
  readonly heart?: readonly Clump[];
}

/** Joins each clump with the nearest one still free into one lump that covers most of both. */
function pairs(clumps: readonly Clump[]): Clump[] {
  const free = [...clumps];
  const out: Clump[] = [];
  for (let a = free.shift(); a !== undefined; a = free.shift()) {
    const one = a;
    const apart = free.map((b) => Math.hypot(one.x - b.x, one.y - b.y, one.z - b.z));
    const [b] = free.splice(apart.indexOf(Math.min(...apart)), 1);
    if (b === undefined) out.push(one);
    else out.push({ x: (one.x + b.x) / 2, y: (one.y + b.y) / 2, z: (one.z + b.z) / 2, r: Math.max(one.r, b.r) + 0.32 * Math.min(...apart) });
  }
  return out;
}

interface Mass {
  readonly position: Float32Array<ArrayBuffer>;
  readonly normal: Float32Array<ArrayBuffer>;
  /** The middle of each lump, at its every point. */
  readonly anchor: Float32Array<ArrayBuffer>;
  readonly uv: Float32Array<ArrayBuffer>;
  readonly index: Uint16Array<ArrayBuffer>;
}

/** The crown's mass: a smooth lump for each clump of leaves. */
export function massArrays(all: readonly Clump[], seed: number, { fill, flat, fine = false, paired = false, frayed = false, heart: core = [] }: MassShape): Mass {
  const clumps = [...(paired ? pairs(all) : all), ...core];
  const random = seeded(seed * 31 + 5);
  const ball = fine ? FINE : COARSE;
  // An icosahedron's faces lie well inside the ball its corners are on.
  const full = fine ? 1 : 1.12;
  const n = ball.points.length;
  const position = new Float32Array(clumps.length * n * 3);
  const normal = new Float32Array(clumps.length * n * 3);
  const anchor = new Float32Array(clumps.length * n * 3);
  const uv = new Float32Array(clumps.length * n * 2);
  const index = new Uint16Array(clumps.length * ball.faces.length);
  const heart = new Vector3();
  for (const c of clumps) heart.add(new Vector3(c.x, c.y, c.z));
  heart.divideScalar(Math.max(1, clumps.length));
  const q = new Vector3();
  const out = new Vector3();
  clumps.forEach((c, k) => {
    out.set(c.x, c.y, c.z).sub(heart).normalize();
    const du = random();
    const dv = random();
    ball.points.forEach((p, i) => {
      const r = c.r * fill * full * (0.86 + 0.28 * random());
      const at = k * n + i;
      const x = c.x + p.x * r;
      const y = c.y + p.y * r * flat;
      const z = c.z + p.z * r;
      position[3 * at] = x;
      position[3 * at + 1] = y;
      position[3 * at + 2] = z;
      // The leaves' gaps, laid flat and drawn along the sun's slant, so they reach the ground about as wide as they are here (./shade-tile.ts).
      uv[2 * at] = du + (x + 0.35 * y) / SHADE_TILE;
      uv[2 * at + 1] = dv + (z - 0.9 * y) / SHADE_TILE;
      // Lit as part of the whole crown, not each lump as a ball of its own.
      q.copy(p).addScaledVector(out, 0.6).normalize();
      anchor[3 * at] = c.x;
      anchor[3 * at + 1] = c.y;
      anchor[3 * at + 2] = c.z;
      normal[3 * at] = q.x;
      normal[3 * at + 1] = q.y;
      normal[3 * at + 2] = q.z;
    });
    ball.faces.forEach((f, i) => {
      index[k * ball.faces.length + i] = k * n + f;
    });
  });
  const mass = { position, normal, anchor, uv, index };
  return frayed ? apart(mass, random) : mass;
}

/** How far a loose face leans out of its lump's skin at most, radians, and how much larger it is, which closes the gaps that leaves. */
const LEAN = 0.75;
const LARGER = 1.14;

/** The same faces, each leaning its own way and showing one patch of the frayed tile (./shade-tile.ts). */
function apart({ position, normal, anchor, index }: Mass, random: () => number): Mass {
  const own = (from: Float32Array): Float32Array<ArrayBuffer> => {
    const to = new Float32Array(3 * index.length);
    index.forEach((n, k) => {
      for (let axis = 0; axis < 3; axis += 1) to[3 * k + axis] = from[3 * n + axis] ?? 0;
    });
    return to;
  };
  const loose = own(position);
  const uv = new Float32Array(2 * index.length);
  const [middle, about, corner] = [new Vector3(), new Vector3(), new Vector3()];
  for (let face = 0; face < index.length; face += 3) {
    middle.set(0, 0, 0);
    for (let k = 0; k < 3; k += 1) middle.add(corner.fromArray(loose, 3 * (face + k)));
    middle.divideScalar(3);
    // It turns about a line in its own plane: from its middle to a point of one side.
    const [first, share] = [Math.floor(3 * random()), random()];
    about.fromArray(loose, 3 * (face + first)).lerp(corner.fromArray(loose, 3 * (face + ((first + 1) % 3))), share).sub(middle).normalize();
    const lean = LEAN * (2 * random() - 1);
    const [which, turn] = [Math.floor(FRAY_PATCHES * random()), Math.floor(3 * random())];
    for (let k = 0; k < 3; k += 1) {
      corner.fromArray(loose, 3 * (face + k)).sub(middle).multiplyScalar(LARGER).applyAxisAngle(about, lean).add(middle).toArray(loose, 3 * (face + k));
      uv.set(frayUv(which, k, turn), 2 * (face + k));
    }
  }
  return { position: loose, normal: own(normal), anchor: own(anchor), uv, index: index.map((_, k) => k) };
}

export function massOf(clumps: readonly Clump[], seed: number, shape: MassShape): BufferGeometry {
  const { position, normal, anchor, uv, index } = massArrays(clumps, seed, shape);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('normal', new BufferAttribute(normal, 3));
  geometry.setAttribute('anchor', new BufferAttribute(anchor, 3));
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
  geometry.setIndex(new BufferAttribute(index, 1));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}
