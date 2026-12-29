/** In the Great Hall a speaker's bare elbow pinched as she raised a hand. */
import { Matrix4, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { MeshBuilder, type Mesh } from '../draw/mesh.js';
import { B, RIGHT_ARM } from '../rig/skeleton.js';
import { MEDIUM, Rig, SKIN } from '../rig/skin.js';
import { figureOf } from '../wear/figures.js';
import { bareArm } from './hand.js';

/** Use the same four bone shares for the position and the facing as the vertex shader. */
function turnedIn(mesh: Mesh, skin: Float32Array): number | undefined {
  const vertices = Array.from({ length: mesh.position.length / 3 }, (_, i) => {
    const rows = new Float64Array(12);
    for (let k = i * 4; k < i * 4 + 4; k++) {
      const offset = 12 * (mesh.bone[k] ?? 0), weight = (mesh.weight[k] ?? 0) / 255;
      for (let j = 0; j < 12; j++) rows[j] = (rows[j] ?? 0) + weight * (skin[offset + j] ?? 0);
    }
    const m = new Matrix4().fromArray([...rows, 0, 0, 0, 1]).transpose();
    const p = new Vector3().fromArray(mesh.position, i * 3).applyMatrix4(m);
    const n = new Vector3().fromArray(mesh.normal, i * 4).transformDirection(m);
    return { p, n };
  });
  const at = (i: number) => {
    const vertex = vertices[mesh.index[i] ?? -1];
    if (!vertex) throw new Error('Missing arm vertex');
    return vertex;
  };
  for (let i = 0; i < mesh.index.length; i += 3) {
    const a = at(i), b = at(i + 1), c = at(i + 2);
    const face = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    if (!(face.dot(a.n.clone().add(b.n).add(c.n)) > 0)) return i / 3;
  }
  return undefined;
}

it.each(['woman', 'man'] as const)('keeps the skin facing out at both bent elbows of a %s', (figure) => {
  const { body, weights } = figureOf(figure), rig = new Rig(body.figure), skin = new Float32Array(SKIN);
  // Short sleeves in cast/dress.ts. A dress and a tee start the grid at different distances from the shoulder.
  for (const from of figure === 'woman' ? [0.11, 0.115] : [0.11, 0.16]) for (const side of [0, 1] as const) {
    const out = new MeshBuilder();
    bareArm(out, body, weights, side, from, 0, 1);
    const mesh = out.done(), local = rig.bind.slice();
    expect(mesh.index.length).toBeGreaterThan(0);
    for (const degrees of [75, 90, 105, 120]) {
      const half = degrees * Math.PI / 360;
      local.set([0, (side === 0 ? -1 : 1) * Math.sin(half), 0, Math.cos(half)], 4 * (B.forearm + side * RIGHT_ARM));
      rig.pose(local, 0, 0, 0, MEDIUM, skin, 0);
      const label = `${side === 0 ? 'left' : 'right'} arm from ${String(from)} m, bent ${String(degrees)} degrees`;
      expect(turnedIn(mesh, skin), label).toBeUndefined();
    }
  }
});
