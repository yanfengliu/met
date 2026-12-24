/** The city's meshes: every house a few boxes and every roof tank a tub, each kind one draw call (./city-plan.ts, ./city-material.ts). */
import { BufferAttribute, BufferGeometry, Group, Mesh } from 'three';
import type { DataTexture, Material, Sphere } from 'three';

import { cityMaterial } from './city-material.js';
import { screened } from './city-screen.js';
import type { Skylines } from './city-screen.js';
import { shadeTexture } from './city-sun.js';
import { SQUARE_SIZE } from './fields.js';
import type { Field } from './fields.js';
import type { Sight } from './sight.js';
import { Tiles } from './tiles.js';

/** Faces of four corners each, in the order of the clock run backwards from outside, and of three; `normals` one to a corner. */
class Faces {
  private readonly points: number[] = [];
  private readonly normals: number[] = [];
  private readonly index: number[] = [];

  add(corners: readonly (readonly [number, number, number])[], normals: readonly (readonly [number, number, number])[]): void {
    const first = this.points.length / 3;
    corners.forEach((p, k) => { this.points.push(...p); this.normals.push(...(normals[k] ?? normals[0] ?? [0, 1, 0])); });
    for (let k = 2; k < corners.length; k += 1) this.index.push(first, first + k - 1, first + k);
  }

  geometry(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.points), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.normals), 3));
    return g.setIndex(this.index);
  }
}

/**
 * A box from (−½, 0, −½) to (½, 1, ½) as an eye sees it: its top and two of its four walls. The shader turns these to the eye, the top to be the underside
 * when the eye is below (./city-material.ts). No eye ever sees the other three, so six triangles draw what twelve would.
 */
function crate(): BufferGeometry {
  const f = new Faces();
  f.add([[-0.5, 1, -0.5], [-0.5, 1, 0.5], [0.5, 1, 0.5], [0.5, 1, -0.5]], [[0, 1, 0]]);
  f.add([[-0.5, 0, -0.5], [-0.5, 0, 0.5], [-0.5, 1, 0.5], [-0.5, 1, -0.5]], [[-1, 0, 0]]);
  f.add([[0.5, 0, -0.5], [-0.5, 0, -0.5], [-0.5, 1, -0.5], [0.5, 1, -0.5]], [[0, 0, -1]]);
  return f.geometry();
}

/** The tub's foot and its rim, as shares of a tank's height; the lid's point is at 1. */
const TUB = [0.3, 0.8] as const;

/**
 * A water tank in the same unit box: the half of its tub that faces the eye, which stands at +X until the shader turns it, a pointed lid, and four legs, each
 * a board that turns to the eye. A leg's normal is its place under the tub with −1 for its height.
 */
function barrel(): BufferGeometry {
  const f = new Faces();
  const on = (turn: number, r: number, y: number): [number, number, number] => [r * Math.cos(turn), y, r * Math.sin(turn)];
  const half = 7;
  for (let k = 0; k < half; k += 1) {
    const [a, b] = [(k / half - 0.5) * Math.PI, ((k + 1) / half - 0.5) * Math.PI];
    f.add([on(b, 0.5, TUB[0]), on(a, 0.5, TUB[0]), on(a, 0.47, TUB[1]), on(b, 0.47, TUB[1])], [on(b, 1, 0), on(a, 1, 0), on(a, 1, 0), on(b, 1, 0)]);
  }
  const round = 11;
  for (let k = 0; k < round; k += 1) {
    const [a, m, b] = [k, k + 0.5, k + 1].map((n) => (n / round) * 2 * Math.PI) as [number, number, number];
    f.add([on(b, 0.55, TUB[1] - 0.02), on(a, 0.55, TUB[1] - 0.02), [0, 1, 0]], [on(b, 0.42, 0.9), on(a, 0.42, 0.9), on(m, 0.42, 0.9)]);
  }
  for (const x of [-0.33, 0.33]) for (const z of [-0.33, 0.33]) f.add([[0, 0, 0.5], [0, 0, -0.5], [0, TUB[0] + 0.02, -0.5], [0, TUB[0] + 0.02, 0.5]], [[x, -1, z]]);
  return f.geometry();
}

/** How high the boxes of each of a field's squares reach, by the square's ball. */
function topsOf({ squares, parts }: Field): (ball: Sphere) => number {
  const key = (x: number, z: number): string => `${String(x)} ${String(z)}`;
  const tops = new Map<string, number>();
  const [at, size] = [parts['boxAt']?.array, parts['boxSize']?.array];
  let n = 0;
  for (let k = 0; k < squares.length; k += SQUARE_SIZE) {
    let top = -Infinity;
    for (const end = n + (squares[k + 4] ?? 0); n < end; n += 1) top = Math.max(top, Number(at?.[4 * n + 1]) + Number(size?.[4 * n + 1]));
    tops.set(key(squares[k] ?? 0, squares[k + 2] ?? 0), top);
  }
  return ({ center }) => tops.get(key(center.x, center.z)) ?? Infinity;
}

/** The city as it is grown: its houses, the water tanks on their roofs, the map of the shade they throw (./city-sun.ts), and what hides what (./city-screen.ts). */
export interface Town {
  readonly houses: Field;
  readonly tanks: Field;
  readonly shade: Uint8Array<ArrayBuffer>;
  readonly cuts: Skylines;
}

export class City extends Group {
  /** Where the houses keep the sun off, for the ground between them too. */
  readonly shade: DataTexture;
  private readonly tiles: readonly (readonly [Tiles, (ball: Sphere) => number])[];
  private readonly cuts: Skylines;

  constructor({ houses, tanks, shade, cuts }: Town) {
    super();
    this.name = 'city';
    this.shade = shadeTexture(shade);
    this.cuts = cuts;
    const material = cityMaterial(this.shade);
    this.tiles = [[this.lay('houses', crate(), houses, material), topsOf(houses)], [this.lay('water-tanks', barrel(), tanks, material), topsOf(tanks)]];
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

  /** Draws the houses of the squares in sight that the row on the avenue does not hide. */
  sort(sight: Sight): void {
    for (const [tiles, topOf] of this.tiles) tiles.update(screened(sight, topOf, this.cuts));
  }
}
