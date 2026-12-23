/**
 * The groves' movable tables and chairs, 30 and 120 (exterior.md [P7]), as the page draws them: grey painted steel with slatted seats and backs, a choice of
 * the common garden kind, since no photograph in the research shows them near by. The model holds plain stand-ins of the same size (src/model/site/plaza.ts),
 * which a walker meets and which throw the shadows; their picture gives way to these.
 */
import { Color, InstancedMesh, LOD, Sphere, Vector3 } from 'three';
import type { BufferGeometry, Camera, Material, Matrix4 } from 'three';

import { CoatBuilder, coat } from './coat.js';
import type { Sight } from './sight.js';

const FRAME = coat(0.2, 0.215, 0.21);
const SLAT = coat(0.3, 0.32, 0.31);
const FOOT = coat(0.05, 0.05, 0.05);

/** A chair facing +Z, its seat 0.45 m up and its back to 0.85 m; the same frame as the model's plain one. `fine` rounds its bars. */
function chair(fine: boolean): BufferGeometry {
  const b = new CoatBuilder();
  const sides = fine ? 6 : 3;
  for (const x of [-0.195, 0.195]) {
    b.bar([x, 0, 0.19], [x, 0.44, 0.165], 0.011, sides, FRAME);
    b.bar([x, 0, -0.235], [x, 0.45, -0.17], 0.011, sides, FRAME);
    b.bar([x, 0.44, -0.17], [x * 0.96, 0.86, -0.255], 0.011, sides, FRAME);
    b.bar([x, 0.437, -0.17], [x, 0.437, 0.17], 0.01, sides, FRAME);
    if (fine) for (const z of [0.19, -0.235]) b.box(x - 0.014, 0, z - 0.014, x + 0.014, 0.015, z + 0.014, FOOT);
  }
  // Slats across the seat, dished a little, and across the back.
  const seat = fine ? 7 : 3;
  for (let k = 0; k < seat; k += 1) {
    const w = 0.37 / seat;
    const z = -0.165 + (k + 0.5) * w;
    const dip = 0.012 * (1 - ((2 * (k + 0.5)) / seat - 1) ** 2);
    b.box(-0.19, 0.447 - dip, z - w * 0.4, 0.19, 0.457 - dip, z + w * 0.4, SLAT);
  }
  const back = fine ? 4 : 2;
  for (let k = 0; k < back; k += 1) {
    const h = 0.26 / back;
    const y = 0.59 + (k + 0.5) * h;
    const z = -0.17 - (0.085 * (y - 0.44)) / 0.42;
    b.box(-0.185, y - h * 0.38, z - 0.004, 0.185, y + h * 0.38, z + 0.006, SLAT);
  }
  return b.build();
}

/** A round table 0.7 m across and 0.74 high on a stem and four feet. */
function table(fine: boolean): BufferGeometry {
  const b = new CoatBuilder();
  const sides = fine ? 28 : 12;
  b.turned([[0.335, 0.716], [0.35, 0.722], [0.35, 0.738], [0.344, 0.742]], sides, SLAT);
  b.turned([[0.034, 0.03], [0.026, 0.12], [0.026, 0.66], [0.06, 0.716]], fine ? 10 : 5, FRAME);
  for (let k = 0; k < 4; k += 1) {
    const [c, s] = [Math.cos((k * Math.PI) / 2 + Math.PI / 4), Math.sin((k * Math.PI) / 2 + Math.PI / 4)];
    b.bar([0.02 * c, 0.07, 0.02 * s], [0.27 * c, 0.022, 0.27 * s], 0.015, fine ? 6 : 3, FRAME);
    if (fine) b.box(0.27 * c - 0.02, 0, 0.27 * s - 0.02, 0.27 * c + 0.02, 0.02, 0.27 * s + 0.02, FOOT);
  }
  return b.build();
}

/** Pieces are drawn fine to this distance, and to the second at all, metres. */
const FINE_TO = 22;
const DRAWN_TO = 230;

class Pieces {
  private readonly places: readonly Matrix4[];
  private readonly balls: readonly Sphere[];
  readonly meshes: readonly [near: InstancedMesh, far: InstancedMesh];

  constructor(name: string, near: BufferGeometry, far: BufferGeometry, material: Material, places: readonly Matrix4[]) {
    this.places = places;
    this.balls = places.map((m) => new Sphere(new Vector3(0, 0.42, 0).applyMatrix4(m), 0.62));
    const mesh = (geometry: BufferGeometry, label: string): InstancedMesh => {
      const made = new InstancedMesh(geometry, material, places.length);
      made.name = `${name}-${label}`;
      made.receiveShadow = true;
      made.frustumCulled = false;
      made.matrixAutoUpdate = false;
      made.setColorAt(0, new Color(1, 1, 1));
      return made;
    };
    this.meshes = [mesh(near, 'near'), mesh(far, 'far')];
    for (const m of this.meshes) for (let k = 0; k < places.length; k += 1) m.setColorAt(k, new Color(1, 1, 1));
  }

  update(sight: Sight): void {
    const counts = [0, 0];
    this.places.forEach((at, k) => {
      const ball = this.balls[k];
      if (ball === undefined) return;
      const away = ball.center.distanceTo(sight.eye);
      if (away > DRAWN_TO || !sight.sees(ball)) return;
      const to = away < FINE_TO ? 0 : 1;
      this.meshes[to].setMatrixAt(counts[to] ?? 0, at);
      counts[to] = (counts[to] ?? 0) + 1;
    });
    this.meshes.forEach((mesh, k) => {
      mesh.count = counts[k] ?? 0;
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.needsUpdate = true;
    });
  }
}

export class Cafe extends LOD {
  private readonly sight: Sight;
  private readonly sets: readonly Pieces[];
  private sorted = -1;

  constructor(sight: Sight, material: Material, tables: readonly Matrix4[], chairs: readonly Matrix4[]) {
    super();
    this.name = 'cafe';
    this.sight = sight;
    this.sets = [new Pieces('tables', table(true), table(false), material, tables), new Pieces('chairs', chair(true), chair(false), material, chairs)];
    for (const set of this.sets) this.add(...set.meshes);
  }

  override update(camera: Camera): void {
    const turn = this.sight.look(camera);
    if (turn === this.sorted) return;
    this.sorted = turn;
    for (const set of this.sets) set.update(this.sight);
  }
}
