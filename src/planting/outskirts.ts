/**
 * Everything round the site that is not the museum's: the ground, Central Park's canopy and the city, drawn outside the build's timeline (docs/design/spec.md,
 * Determinism contract). Nothing here is walked on, picked or cut. What is measured and what is filler: ./land.ts.
 */
import { InstancedMesh, LOD, Matrix4, Mesh } from 'three';
import type { BufferGeometry, Camera, Material, Object3D, Vector3 } from 'three';

import { siteMaterials } from '../model/site/materials.js';
import { NEEDLE_AT, NEEDLE_SHAFT } from '../model/site/rocks.js';
import { geometryOf } from './arrays.js';
import type { Arrays } from './arrays.js';
import { City } from './city.js';
import type { Town } from './city.js';
import { FarTrees } from './far-trees.js';
import type { Field } from './fields.js';
import type { OuterGround } from './land-ground.js';
import { landMaterial, sunLand } from './land-material.js';
import { rootOf } from './sight.js';
import type { Sight } from './sight.js';

function still<T extends Object3D>(object: T): T {
  object.matrixAutoUpdate = false;
  object.updateMatrix();
  return object;
}

/** One instance of what is drawn once. The model's pieces are instances too, so a material that both hold needs one shader program and not two. */
function once(geometry: BufferGeometry, material: Material, at = new Matrix4()): InstancedMesh {
  const mesh = new InstancedMesh(geometry, material, 1);
  mesh.setMatrixAt(0, at);
  return still(mesh);
}

/** What stands round the site, as it is grown (./grow.ts). */
export interface Round {
  readonly ground: OuterGround;
  /** The bodies of all trees: those with leaves of their own near by, and the park's beyond them. */
  readonly trees: Field;
  readonly town: Town;
}

export class Outskirts extends LOD {
  private readonly sight: Sight;
  private readonly trees: FarTrees;
  private readonly city: City;
  /** The shaft of Cleopatra's Needle, whose base stands in the model (src/model/site/rocks.ts) and whose shade ./street-shade.ts throws. */
  private readonly needle: Mesh;
  private readonly toSun: Vector3;
  private plane: Object3D | null = null;
  private sorted = -1;

  constructor(sight: Sight, toSun: Vector3, { ground, trees, town }: Round) {
    super();
    this.name = 'outskirts';
    this.sight = sight;
    this.toSun = toSun;
    this.city = new City(town);
    const lay = (name: string, mesh: Arrays, material: Material, shared = false): void => {
      const laid = shared ? once(geometryOf(mesh), material) : still(new Mesh(geometryOf(mesh), material));
      laid.name = name;
      laid.receiveShadow = true;
      this.add(laid);
    };
    lay('land', ground.land, landMaterial(this.city.shade));
    lay('streets', ground.asphalt, siteMaterials.asphalt, true);
    lay('sidewalks', ground.sidewalk, siteMaterials.walk, true);
    lay('curbs', ground.granite, siteMaterials.granite);
    lay('park-wall', ground.wall, siteMaterials.wallStone);
    lay('street-paint', ground.paint, siteMaterials.paint, true);
    this.trees = new FarTrees(trees, toSun);
    this.needle = once(NEEDLE_SHAFT, siteMaterials.needle, NEEDLE_AT);
    this.needle.name = 'needle-shaft';
    this.needle.receiveShadow = true;
    this.add(this.trees, this.city, this.needle);
  }

  /** In a section or a floor's plan only the ground stays. The plain grid the viewer lays under a model alone (src/viewer/environment.ts) gives way to it. */
  show(open: boolean): void {
    this.trees.visible = this.city.visible = this.needle.visible = open;
    sunLand(open ? this.toSun : null);
    if (this.plane === null) {
      this.plane = rootOf(this).getObjectByName('workspace-ground') ?? null;
    }
    if (this.plane !== null) this.plane.visible = false;
  }

  override update(camera: Camera): void {
    const turn = this.sight.look(camera);
    if (turn === this.sorted || !this.city.visible) return;
    this.sorted = turn;
    this.trees.sort(this.sight);
    this.city.sort(this.sight);
  }
}
