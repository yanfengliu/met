/** A low loafer must meet the sock even after the distant mesh loses rows at the collar. */
import { expect, it } from 'vitest';
import { makeParts } from '../cast/parts.js';
import { SLOT } from '../draw/mesh.js';
import type { Mesh } from '../draw/mesh.js';

/** Highest leather and lowest sock on a vertical slice across the instep, seen from the side. */
function overlap(mesh: Mesh, ahead: number): number {
  let leather = -Infinity, sock = Infinity;
  for (let i = 0; i < mesh.index.length; i += 3) for (let j = 0; j < 3; j++) {
    const a = mesh.index[i + j] ?? 0, b = mesh.index[i + (j + 1) % 3] ?? 0;
    const z = mesh.position[3 * a + 2] ?? 0, end = mesh.position[3 * b + 2] ?? 0;
    if ((z < ahead) === (end < ahead)) continue;
    const y = mesh.position[3 * a + 1] ?? 0, height = y + ((mesh.position[3 * b + 1] ?? 0) - y) * (ahead - z) / (end - z);
    if (mesh.kind[4 * a] === SLOT.shoe) leather = Math.max(leather, height);
    if (mesh.kind[4 * a] === SLOT.sock) sock = Math.min(sock, height);
  }
  return leather - sock;
}

it('leaves no daylight between the sock and the loafer on either figure', () => {
  const names = ['shoes.loafer.woman', 'shoes.loafer.man'], parts = makeParts(names, () => 0);
  for (const name of names) {
    const meshes = parts.get(name)?.meshes;
    if (meshes?.length !== 3) throw new Error('Missing loafer meshes');
    for (const mesh of meshes) for (const z of [0, 0.01, 0.02]) expect(overlap(mesh, z)).toBeGreaterThan(0);
  }
});
