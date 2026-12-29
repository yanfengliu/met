/**
 * The planting drawn outside the build's timeline: each kind of plant is one crown mesh (./crown.ts) set down many times, and every plant draws the share of
 * its cards that its distance from the eye asks for (`keepAt`). Plants of a kind with about the same share go down in one draw call; the shader does the
 * rest, so a plant moving from one call to the next does not change on screen.
 */
import { BufferAttribute, BufferGeometry, Color, Group, InstancedMesh, Sphere, Vector3 } from 'three';
import type { Material, Matrix4 } from 'three';

import { geometryOf } from './arrays.js';
import { CARD_INDICES } from './crown.js';
import type { CrownMesh, Rgb } from './crown.js';
import { KEEP, OPEN_TWIGS_TO, TWIGS_TO, keepAt } from './leaf-material.js';
import type { Thinning } from './leaf-material.js';
import { plantMatrix } from './plants.js';
import type { Plant } from './plants.js';
import type { Sight } from './sight.js';

/**
 * The most of a crown each draw call shows, by kind: plants drawing no more than a share of their cards go into its call. A choice between triangles and calls,
 * made where the plaza is dearest: many steps for the planes, which stand near and along the whole avenue, fewer for the lindens' two short rows, the park's
 * far trees and the beds' low plants.
 */
export const SHARES = { street: [1, 0.64, 0.32, 0.13, KEEP.least], close: [1, 0.5, 0.17], wide: [1, 0.62, 0.26, KEEP.least], low: [1, 0.34, KEEP.least] } as const;

/** The plants of a call go into the next richer one in use where that draws no more than this many cards over: they cost less than a call. */
const SPARE = 620;

/** What a plant's material is multiplied by. */
export type Tint = (plant: Plant) => Rgb;
const ownTint: Tint = (plant) => plant.tint ?? [1, 1, 1];

/** One draw call's plants. Its buffers are written only where the list of them changes, so standing still costs nothing. */
class Roster {
  readonly mesh: InstancedMesh;
  private readonly held: Int32Array;
  private readonly tint: Tint;
  private count = 0;
  private stale = false;

  constructor(name: string, geometry: BufferGeometry, material: Material, plants: readonly Plant[], tint: Tint = ownTint) {
    this.tint = tint;
    this.mesh = new InstancedMesh(geometry, material, plants.length);
    this.mesh.name = name;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.matrixAutoUpdate = false;
    this.mesh.visible = false;
    this.mesh.count = 0;
    if (plants.some((p) => p.tint !== undefined)) this.mesh.setColorAt(0, new Color(1, 1, 1));
    this.held = new Int32Array(plants.length).fill(-1);
  }

  begin(): void {
    this.count = 0;
  }

  add(k: number, plant: Plant, matrix: Matrix4): void {
    const at = this.count;
    this.count += 1;
    if (this.held[at] === k) return;
    this.held[at] = k;
    this.mesh.setMatrixAt(at, matrix);
    if (this.mesh.instanceColor !== null) this.mesh.setColorAt(at, new Color(...this.tint(plant)));
    this.stale = true;
  }

  end(): void {
    this.mesh.count = this.count;
    this.mesh.visible = this.count > 0;
    if (!this.stale) return;
    this.stale = false;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor !== null) this.mesh.instanceColor.needsUpdate = true;
  }
}

/** The balls the plants of a mesh stand in, and their matrices. */
function standing(plants: readonly Plant[], geometry: BufferGeometry): readonly { readonly plant: Plant; readonly matrix: Matrix4; readonly ball: Sphere }[] {
  if (geometry.boundingSphere === null) geometry.computeBoundingSphere();
  const own = geometry.boundingSphere ?? new Sphere(new Vector3(), 20);
  return plants.map((plant) => {
    const matrix = plantMatrix(plant);
    return { plant, matrix, ball: own.clone().applyMatrix4(matrix) };
  });
}

/** Stems and limbs of trees that stand outside the model, each drawn while its foot is within `to` metres of the eye. */
export class StemLayer extends Group {
  private readonly plants: ReturnType<typeof standing>;
  private readonly roster: Roster;
  private readonly to: number;

  constructor(name: string, geometry: BufferGeometry, material: Material, plants: readonly Plant[], to: number, tint?: Tint) {
    super();
    this.name = name;
    this.plants = standing(plants, geometry);
    this.roster = new Roster(`${name}#0`, geometry, material, plants, tint);
    this.to = to;
    this.add(this.roster.mesh);
  }

  update(sight: Sight): void {
    this.roster.begin();
    this.plants.forEach(({ plant, matrix, ball }, k) => {
      if (ball.center.distanceTo(sight.eye) < this.to && sight.sees(ball)) this.roster.add(k, plant, matrix);
    });
    this.roster.end();
  }
}

/**
 * Every card at and beyond this index has already shrunk to its anchor in the vertex shader.
 * The ranks are in ascending order. Use the actual bytes because several blades on one shoot
 * can have the same rank. Keep a whole extra rank for differences between CPU and GPU distances.
 * Above .86 the shader starts to bring back the last ranks. The seedling has no ranks at all.
 */
function needed(mesh: CrownMesh, keep: number): number {
  const tone = mesh.parts['tone']?.array;
  if (!tone || keep >= 0.86) return mesh.indices;
  const last = Math.ceil(255 * keep * 1.0001);
  let lo = 0, hi = mesh.cards;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    const vertex = mesh.index[mid * CARD_INDICES] ?? 0;
    if ((tone[4 * vertex] ?? 0) <= last) lo = mid + 1;
    else hi = mid;
  }
  return lo * CARD_INDICES;
}

export class LeafLayer extends Group {
  /** How far off the nearest plant drawn stands, metres. */
  nearest = Infinity;
  private readonly plants: ReturnType<typeof standing>;
  private readonly calls: readonly Roster[];
  private readonly shares: readonly number[];
  /** How many cards each call draws of a plant, and the plants it holds for the picture being sorted, by number. */
  private readonly cards: readonly number[];
  private readonly held: readonly number[][];
  private readonly crown: CrownMesh;
  private readonly limits: readonly number[];
  private readonly reach: Float64Array;
  private readonly twigs: number;
  private readonly small: number;
  private readonly power: number;
  private readonly end: number;

  /** `small`, `end`, past which no plant has a leaf left, and `thins` are the material's own (./leaf-material.ts, LeafSurface). */
  constructor(name: string, mesh: CrownMesh, material: Material, plants: readonly Plant[], shares: readonly number[], small = 1, end = Infinity, thins?: Thinning, open = false) {
    super();
    this.name = name;
    this.small = small / (thins?.nearer ?? 1);
    this.power = thins?.power ?? KEEP.power;
    this.end = end;
    this.shares = shares;
    this.crown = mesh;
    this.reach = new Float64Array(plants.length);
    this.twigs = mesh.indices > mesh.cards * CARD_INDICES ? (open ? OPEN_TWIGS_TO : TWIGS_TO) : 0;
    this.cards = shares.map((share) => Math.ceil(mesh.cards * share));
    this.held = shares.map(() => []);
    const whole = geometryOf(mesh);
    // The seedling used to link the shaders has a single triangle and no fine wood or leaf attributes.
    const firstTwig = mesh.cards * CARD_INDICES;
    const wood = open && mesh.indices > firstTwig ? mesh.index.subarray(firstTwig, mesh.indices) : undefined;
    if (wood !== undefined) {
      // A twig has no leaf rank. Use that byte for its longer reach, leaving the worker's arrays intact.
      const tone = whole.getAttribute('tone').clone();
      for (const vertex of wood) tone.setX(vertex, 1);
      whole.setAttribute('tone', tone);
    }
    this.plants = standing(plants, whole);
    this.calls = this.cards.map((cards, k) => {
      const part = new BufferGeometry();
      for (const [key, attribute] of Object.entries(whole.attributes)) part.setAttribute(key, attribute);
      part.setIndex(whole.getIndex());
      part.boundingSphere = whole.boundingSphere;
      const leaves = cards * CARD_INDICES;
      if (wood !== undefined && k === 1) {
        // Keep the same twigs behind the thinner set of sprays in the same draw call.
        const index = mesh.index.slice(0, leaves + wood.length);
        index.set(wood, leaves);
        part.setIndex(new BufferAttribute(index, 1));
        part.setDrawRange(0, index.length);
      } else part.setDrawRange(0, k === 0 ? mesh.indices : leaves);
      const call = new Roster(`${name}#${String(k)}`, part, material, plants);
      this.add(call.mesh);
      return call;
    });
    this.limits = this.calls.map((call) => call.mesh.geometry.drawRange.count);
  }

  /** Sorts the plants in sight into draw calls, but for those from number `own` on when `all` is false. */
  update(sight: Sight, all = true, own = 0): void {
    for (const list of this.held) list.length = 0;
    this.nearest = Infinity;
    this.plants.forEach(({ plant, ball }, k) => {
      if ((!all && k >= own) || !sight.sees(ball)) return;
      const away = Math.hypot(plant.x - sight.eye.x, plant.y - sight.eye.y, plant.z - sight.eye.z);
      if (away > this.end) return;
      this.nearest = Math.min(this.nearest, away);
      const keep = this.small === 1 && away < TWIGS_TO ? 1 : keepAt(away * this.small, this.power);
      let to = 0;
      while (to + 1 < this.calls.length && keep <= (this.shares[to + 1] ?? 0) + 1e-6) to += 1;
      // Wood follows the leaves in the index. Keep the whole run while a twig could still be seen.
      this.reach[k] = away < this.twigs + 0.01 ? 1 : keep;
      this.held[to]?.push(k);
    });
    for (let from = this.held.length - 1; from > 0; from -= 1) {
      const few = this.held[from] ?? [];
      let to = from - 1;
      while (to >= 0 && this.held[to]?.length === 0) to -= 1;
      if (to >= 0 && few.length * ((this.cards[to] ?? 0) - (this.cards[from] ?? 0)) < SPARE) this.held[to]?.push(...few.splice(0));
    }
    this.calls.forEach((call, to) => {
      call.begin();
      let reach = 0;
      for (const k of this.held[to] ?? []) {
        const own = this.plants[k];
        reach = Math.max(reach, this.reach[k] ?? 1);
        if (own !== undefined) call.add(k, own.plant, own.matrix);
      }
      // Measure after sharing calls. A nearer tree may need more cards than the ones added last.
      const limit = this.limits[to] ?? this.crown.indices;
      call.mesh.geometry.setDrawRange(0, reach === 0 ? limit : Math.min(limit, needed(this.crown, reach)));
      call.end();
    });
  }
}
