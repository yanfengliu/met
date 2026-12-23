/**
 * The shade that the far curb's trees and posts throw on the road, the sidewalk and the cars, and Cleopatra's Needle on the park. The sun's maps are drawn
 * once, and again only when the model changes, from everything that stands in the scene at that moment; so these stand there always, whole, and draw nothing
 * in the picture itself. The trees throw what the groves' planes do in the model: plain masses with leaf-sized holes (./mass-material.ts).
 */
import { BufferGeometry, Color, Group, InstancedMesh, Matrix4 } from 'three';
import type { Material } from 'three';

import { SITE_MAX_X, SITE_MIN_X } from '../model/frame.js';
import { EAST_LINE_Z } from '../model/site/ground.js';
import { siteMaterials } from '../model/site/materials.js';
import { NEEDLE_AT, NEEDLE_SHAFT } from '../model/site/rocks.js';
import { geometryOf } from './arrays.js';
import { CoatBuilder, coat } from './coat.js';
import { plantMatrix } from './plants.js';
import { GROVE_PLANES } from './species.js';
import type { StreetMeshes } from './street-meshes.js';
import { STREET_TREES } from './street-plan.js';

/** Past the site the sun's maps end. */
const inReach = (x: number, z: number): boolean => x > SITE_MIN_X && x < SITE_MAX_X && z < EAST_LINE_Z;

/**
 * `geometry` at every one of `places`, in the shadow maps alone: three.js asks for it just before it draws one, and the count is 0 at any other time.
 * `tinted` says whether the material's other instances have colours of their own, so that both share one program.
 */
function thrown(name: string, geometry: BufferGeometry, material: Material, places: readonly Matrix4[], tinted = false): InstancedMesh {
  const mesh = new InstancedMesh(geometry, material, places.length);
  mesh.name = `${name}-shade`;
  places.forEach((place, k) => { mesh.setMatrixAt(k, place); });
  if (tinted) mesh.setColorAt(0, new Color(1, 1, 1));
  mesh.castShadow = true;
  mesh.matrixAutoUpdate = false;
  mesh.computeBoundingSphere();
  mesh.count = 0;
  mesh.onBeforeShadow = () => { mesh.count = places.length; };
  mesh.onAfterShadow = () => { mesh.count = 0; };
  return mesh;
}

export class StreetShade extends Group {
  /** `curb` is the far curb's furniture as the street draws it, of which each thing starts at one of `starts` and stands in one of `balls`. */
  constructor(curb: BufferGeometry, { starts, balls }: Pick<StreetMeshes, 'starts' | 'balls'>, material: Material) {
    super();
    this.name = 'street-shade';
    const trees = STREET_TREES.filter((t) => inReach(t.x, t.z));
    GROVE_PLANES.forEach(({ mass }, shape) => {
      this.add(thrown(`street-crowns-${String(shape)}`, mass, siteMaterials.crownPlane, trees.filter((t) => t.shape === shape).map(plantMatrix)));
    });
    const stem = new CoatBuilder();
    stem.bar([0, -0.1, 0], [0, 4.6, 0], 0.1, 6, coat(0.2, 0.2, 0.2));
    this.add(thrown('street-stems', geometryOf(stem.arrays()), material, trees.map(plantMatrix), true));
    // The things run from south to north in one mesh, so those within reach are one stretch of it.
    const reached = balls.flatMap(([x, , z], k) => (inReach(x, z) ? [k] : []));
    const [from, to] = [starts[reached[0] ?? 0] ?? 0, starts[(reached[reached.length - 1] ?? -1) + 1] ?? 0];
    const things = new BufferGeometry();
    for (const [name, attribute] of Object.entries(curb.attributes)) things.setAttribute(name, attribute);
    things.setIndex(curb.index);
    things.boundingSphere = curb.boundingSphere;
    things.setDrawRange(from, to - from);
    this.add(thrown('far-curb', things, material, [new Matrix4()], true));
    this.add(thrown('needle', NEEDLE_SHAFT, siteMaterials.needle, [NEEDLE_AT]));
  }
}
