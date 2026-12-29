/** A pack exposed the back of a jacket sleeve. The first fix pinched a tote carrier's forearm. */
import { Matrix4, Vector3 } from 'three';
import { expect, it } from 'vitest';
import type { Mesh } from '../draw/mesh.js';
import { B, RIGHT_ARM } from '../rig/skeleton.js';
import { MEDIUM, Rig, SKIN } from '../rig/skin.js';
import { figureOf } from './figures.js';
import { makeTop } from './wardrobe.js';

/** Compare each posed sleeve triangle with the directions the shader lights it from. */
function facing(mesh: Mesh, skin: Float32Array, elbow: Vector3, side: number, rig: Rig): { total: number; reversed: number; inside: number } {
  const arm = [B.arm + side * RIGHT_ARM, B.forearm + side * RIGHT_ARM, B.elbowHalf + side, B.twist + side];
  const joint = (bone: number): Vector3 => new Vector3().fromArray(rig.p, (bone + side * RIGHT_ARM) * 3);
  const centre = joint(B.forearm), lower = joint(B.hand).sub(centre), half = lower.length() / 2;
  const along = lower.normalize(), inward = joint(B.arm).sub(centre).projectOnPlane(along).normalize();
  const vertices = Array.from({ length: mesh.position.length / 3 }, (_, i) => {
    const p = new Vector3().fromArray(mesh.position, i * 3);
    const below = p.y < elbow.y;
    if (p.distanceTo(elbow) > (below ? 0.2 : 0.15)) return;
    const rows = new Float64Array(12);
    for (let k = i * 4; k < i * 4 + 4; k++) {
      const bone = mesh.bone[k] ?? 0, weight = (mesh.weight[k] ?? 0) / 255;
      if (!weight) continue;
      if (!arm.includes(bone)) return;
      for (let j = 0; j < 12; j++) rows[j] = (rows[j] ?? 0) + weight * (skin[12 * bone + j] ?? 0);
    }
    const m = new Matrix4().fromArray([...rows, 0, 0, 0, 1]).transpose();
    p.applyMatrix4(m).sub(centre);
    return { p, n: new Vector3().fromArray(mesh.normal, i * 4).transformDirection(m), below, d: p.dot(along) - half, depth: p.dot(inward) };
  });
  const at = (i: number) => vertices[mesh.index[i] ?? -1];
  let total = 0, reversed = 0, inside = 0;
  // Slice the lower sleeve halfway to the wrist. The furthest crossing on the
  // inside measures how much room the sleeve leaves between the bone and fold.
  type Point = NonNullable<ReturnType<typeof at>>;
  function cross(a: Point, b: Point): void {
    if (!a.below || !b.below || a.d * b.d > 0 || a.d === b.d) return;
    inside = Math.max(inside, a.depth + (b.depth - a.depth) * a.d / (a.d - b.d));
  }
  for (let i = 0; i < mesh.index.length; i += 3) {
    const a = at(i), b = at(i + 1), c = at(i + 2);
    if (!a || !b || !c) continue;
    const face = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
    cross(a, b);
    cross(b, c);
    cross(c, a);
    total++;
    if (!(face.dot(a.n.clone().add(b.n).add(c.n)) > 0)) reversed++;
  }
  return { total, reversed, inside };
}

for (const name of ['jacketM', 'jacketW'] as const) it(`keeps both sleeves of ${name} full and facing out as the elbows bend`, () => {
  const { body } = figureOf(name === 'jacketM' ? 'man' : 'woman'), rig = new Rig(body.figure), skin = new Float32Array(SKIN);
  const { meshes } = makeTop(name).part(0);
  expect(meshes.length).toBeGreaterThan(0);
  for (const side of [0, 1]) {
    const joint = B.forearm + side * RIGHT_ARM, centre = body.joints.p[joint];
    if (!centre) throw Error('Missing elbow');
    const elbow = new Vector3(...centre), local = rig.bind.slice();
    for (const degrees of [90, 126, 150]) {
      const half = degrees * Math.PI / 360;
      local.set([0, (side === 0 ? -1 : 1) * Math.sin(half), 0, Math.cos(half)], 4 * joint);
      rig.pose(local, 0, 0, 0, MEDIUM, skin, 0);
      for (const [level, mesh] of meshes.entries()) {
        const label = `${side === 0 ? 'left' : 'right'} sleeve bent ${String(degrees)} degrees at level ${String(level)}`;
        const { total, reversed, inside } = facing(mesh, skin, elbow, side, rig);
        expect(total, label).toBeGreaterThan(20);
        expect(reversed, label).toBe(0);
        if (degrees === 126) expect(inside, label).toBeGreaterThan(0.029);
      }
    }
  }
});
