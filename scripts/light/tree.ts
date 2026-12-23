/** Puts triangles into the tree the light bake's rays walk (./tracer.ts), on memory its threads share. */
import { BufferAttribute, BufferGeometry } from 'three';
import { MeshBVH, SAH } from 'three-mesh-bvh';

import type { TriangleSet } from './tracer.js';

const sharedFloats = (length: number): Float32Array => new Float32Array(new SharedArrayBuffer(length * 4));
const sharedWords = (length: number): Uint32Array => new Uint32Array(new SharedArrayBuffer(length * 4));

/** `corners`: nine numbers a triangle; `kinds`: a word each (./tracer.ts KIND and its colour). */
export function treeOf(corners: Float32Array, kinds: Uint32Array): TriangleSet {
  const count = kinds.length;
  const soup = new BufferGeometry();
  soup.setAttribute('position', new BufferAttribute(corners, 3));
  const tree = new MeshBVH(soup, { strategy: SAH, targetLeafSize: 4, maxDepth: 60 });
  const order = soup.index;
  if (order === null) throw new Error('light scene: the tree kept no triangle order.');
  const triangles = sharedFloats(count * 9);
  const words = sharedWords(count);
  for (let i = 0; i < count; i += 1) {
    const a = order.getX(3 * i) * 3;
    const b = order.getX(3 * i + 1) * 3;
    const c = order.getX(3 * i + 2) * 3;
    words[i] = kinds[Math.floor(a / 9)] ?? 0;
    for (let k = 0; k < 3; k += 1) {
      const p = corners[a + k] ?? 0;
      triangles[9 * i + k] = p;
      triangles[9 * i + 3 + k] = (corners[b + k] ?? 0) - p;
      triangles[9 * i + 6 + k] = (corners[c + k] ?? 0) - p;
    }
  }
  const roots = (tree as unknown as { _roots: ArrayBuffer[] })._roots;
  if (roots.length !== 1 || roots[0] === undefined) throw new Error(`light scene: expected one tree, got ${String(roots.length)}.`);
  const links = sharedWords(roots[0].byteLength / 4);
  links.set(new Uint32Array(roots[0]));
  return { triangles, words, nodes: new Float32Array(links.buffer), links };
}
