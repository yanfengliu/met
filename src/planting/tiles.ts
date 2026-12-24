/**
 * Draws a field of thousands of small instances (./fields.ts), of which only the squares of ground in sight go to the graphics card. The buffers are written
 * only when the list of squares in sight changes.
 */
import { InstancedBufferAttribute, InstancedBufferGeometry, Sphere, Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import { sphereOf } from './arrays.js';
import { SQUARE_SIZE } from './fields.js';
import type { Field } from './fields.js';
import type { Sight } from './sight.js';

/** One square's instances: its ball, and where they stand in the full list. */
interface Tile {
  readonly ball: Sphere;
  readonly from: number;
  readonly count: number;
}

export class Tiles {
  readonly geometry = new InstancedBufferGeometry();
  private readonly tiles: readonly Tile[];
  /** Each instanced attribute as the picture has it, and the full list it is filled from. */
  private readonly parts: readonly { readonly live: InstancedBufferAttribute; readonly all: Float32Array }[];
  /** The squares drawn now; null before the first picture, when all are. */
  private shown: readonly number[] | null = null;
  private drawn: number;

  /** `shape` is what each instance draws. */
  constructor(shape: BufferGeometry, { count, parts, squares }: Field) {
    const { geometry } = this;
    geometry.setAttribute('position', shape.getAttribute('position'));
    geometry.setAttribute('normal', shape.getAttribute('normal'));
    geometry.setIndex(shape.getIndex());
    this.parts = Object.entries(parts).map(([name, { array, size }]) => {
      const all = array as Float32Array;
      const live = new InstancedBufferAttribute(new Float32Array(all), size);
      geometry.setAttribute(name, live);
      return { live, all };
    });
    geometry.instanceCount = count;
    geometry.boundingSphere = new Sphere(new Vector3(), 1e5);
    let from = 0;
    this.tiles = Array.from({ length: squares.length / SQUARE_SIZE }, (_, k) => {
      const [x = 0, y = 0, z = 0, r = 0, held = 0] = squares.subarray(k * SQUARE_SIZE, (k + 1) * SQUARE_SIZE);
      from += held;
      return { ball: sphereOf([x, y, z, r]), from: from - held, count: held };
    });
    this.drawn = count;
  }

  update(sight: Pick<Sight, 'sees'>): void {
    const shown: number[] = [];
    this.tiles.forEach(({ ball }, k) => {
      if (sight.sees(ball)) shown.push(k);
    });
    const was = this.shown;
    // What is already in its place at the front of the buffers stays.
    let same = 0;
    while (was !== null && same < shown.length && shown[same] === was[same]) same += 1;
    if (was !== null && same === shown.length && same === was.length) return;
    this.shown = shown;
    let at = 0;
    let kept = 0;
    shown.forEach((k, n) => {
      const tile = this.tiles[k];
      if (tile === undefined) return;
      if (n < same) kept = at + tile.count;
      else for (const { live, all } of this.parts) (live.array as Float32Array).set(all.subarray(tile.from * live.itemSize, (tile.from + tile.count) * live.itemSize), at * live.itemSize);
      at += tile.count;
    });
    this.drawn = at;
    this.geometry.instanceCount = at;
    if (at === kept) return;
    for (const { live } of this.parts) {
      live.addUpdateRange(kept * live.itemSize, (at - kept) * live.itemSize);
      live.needsUpdate = true;
    }
  }

  get count(): number {
    return this.drawn;
  }
}
