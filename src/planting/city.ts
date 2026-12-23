/** The city's meshes: every house a box and every roof tank a barrel, each kind one draw call (./city-plan.ts, ./city-material.ts). */
import { BoxGeometry, CylinderGeometry, Group, Mesh } from 'three';
import type { BufferGeometry, DataTexture, Material } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

import { cityMaterial } from './city-material.js';
import { shadeTexture } from './city-sun.js';
import type { Field } from './fields.js';
import type { Sight } from './sight.js';
import { Tiles } from './tiles.js';

/** A box from (−½, 0, −½) to (½, 1, ½) without its underside. */
function crate(): BufferGeometry {
  const g = new BoxGeometry(1, 1, 1);
  g.translate(0, 0.5, 0);
  const index = [...(g.getIndex()?.array ?? [])];
  const normal = g.getAttribute('normal');
  g.setIndex(index.filter((_, k) => normal.getY(index[k - (k % 3)] ?? 0) > -0.5));
  g.clearGroups();
  return g;
}

/** A wooden water tank under its conical lid, on four iron legs, in the same unit box. */
function barrel(): BufferGeometry {
  const tub = new CylinderGeometry(0.47, 0.5, 0.5, 11, 1, true).translate(0, 0.53, 0);
  const lid = new CylinderGeometry(0, 0.55, 0.22, 11, 1, true).translate(0, 0.89, 0);
  const legs = [-0.3, 0.3].flatMap((x) => [-0.3, 0.3].map((z) => new BoxGeometry(0.07, 0.3, 0.07).translate(x, 0.14, z)));
  const deck = new BoxGeometry(0.92, 0.03, 0.92).translate(0, 0.275, 0);
  return mergeGeometries([tub, lid, deck, ...legs]);
}

/** The city as it is grown: its houses, the water tanks on their roofs, and the map of the shade they throw (./city-sun.ts). */
export interface Town {
  readonly houses: Field;
  readonly tanks: Field;
  readonly shade: Uint8Array<ArrayBuffer>;
}

export class City extends Group {
  /** Where the houses keep the sun off, for the ground between them too. */
  readonly shade: DataTexture;
  private readonly tiles: readonly Tiles[];

  constructor({ houses, tanks, shade }: Town) {
    super();
    this.name = 'city';
    this.shade = shadeTexture(shade);
    const material = cityMaterial(this.shade);
    this.tiles = [this.lay('houses', crate(), houses, material), this.lay('water-tanks', barrel(), tanks, material)];
  }

  private lay(name: string, shape: BufferGeometry, boxes: Field, material: Material): Tiles {
    const tiles = new Tiles(shape, boxes);
    const mesh = new Mesh(tiles.geometry, material);
    mesh.name = name;
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    this.add(mesh);
    return tiles;
  }

  /** Draws the houses of the squares in sight. */
  sort(sight: Sight): void {
    for (const tiles of this.tiles) tiles.update(sight);
  }
}
