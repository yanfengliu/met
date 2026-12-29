/** At a deep bend the rows inside the knee used to fold back through the calf. */
import { Matrix4, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { MeshBuilder } from '../draw/mesh.js';
import { B, RIGHT_LEG } from '../rig/skeleton.js';
import { MEDIUM, Rig, SKIN } from '../rig/skin.js';
import { figureOf } from '../wear/figures.js';
import { INTO_SHOE, bareLeg } from './leg.js';

it.each(['man', 'woman'] as const)('keeps the knee facing out at every mesh level on the %s figure', (name) => {
  const { body, weights } = figureOf(name), rig = new Rig(body.figure), local = rig.bind.slice(), skin = new Float32Array(SKIN);
  // Visitor 27 sitting on the steps reaches 131 degrees. Check both sides at 135 degrees.
  const half = 3 * Math.PI / 8;
  for (const leg of [B.shin, B.shin + RIGHT_LEG]) local.set([Math.sin(half), 0, 0, Math.cos(half)], leg * 4);
  rig.pose(local, 0, 0, 0, MEDIUM, skin, 0);
  const bones = Array.from({ length: SKIN / 12 }, (_, i) => new Matrix4().fromArray([...skin.subarray(i * 12, i * 12 + 12), 0, 0, 0, 1]).transpose());
  for (const step of [1, 2, 4]) {
    const out = new MeshBuilder();
    for (const side of [0, 1] as const) bareLeg(out, body, weights, side, 0.3, 0, step, name === 'man' ? 0.045 : -INTO_SHOE, name === 'man' ? 0 : 0.18);
    const mesh = out.done();
    const posed = Array.from({ length: out.count }, (_, i) => {
      const m = new Matrix4().multiplyScalar(0);
      for (let j = 4 * i; j < 4 * i + 4; j++) {
        const b = bones[mesh.bone[j] ?? 0], share = (mesh.weight[j] ?? 0) / 255;
        if (b && share > 0) for (let c = 0; c < 16; c++) m.elements[c] = (m.elements[c] ?? 0) + share * (b.elements[c] ?? 0);
      }
      return { p: new Vector3().fromArray(mesh.position, i * 3).applyMatrix4(m), n: new Vector3().fromArray(mesh.normal, i * 4).transformDirection(m) };
    });
    const at = (i: number) => {
      const v = posed[mesh.index[i] ?? -1];
      if (!v) throw Error('Missing leg vertex');
      return v;
    };
    let reversed = 0;
    const u = new Vector3(), v = new Vector3(), n = new Vector3();
    for (let i = 0; i < mesh.index.length; i += 3) {
      const a = at(i), b = at(i + 1), c = at(i + 2);
      const outward = u.subVectors(b.p, a.p).cross(v.subVectors(c.p, a.p)).dot(n.copy(a.n).add(b.n).add(c.n));
      if (!(outward > 0)) reversed++;
    }
    // At close range spread the 135-degree turn across the cap. No single
    // edge should take a third of the bend against the dark shorts.
    if (step === 1) for (const j of [B.shin, B.shin + RIGHT_LEG]) {
      const knee = body.joints.p[j];
      if (!knee) throw Error('Missing knee');
      const line = new Map<number, Vector3>();
      posed.forEach(({ p }, i) => {
        const atRest = new Vector3().fromArray(mesh.position, i * 3);
        if (atRest.z > 0 && Math.abs(atRest.x - knee[0]) < 0.006 && Math.abs(atRest.y - knee[1]) < 0.13) line.set(atRest.y, p);
      });
      const cap = [...line].sort(([y], [z]) => z - y).map(([, p]) => p);
      expect(cap.length).toBeGreaterThan(5);
      let turn = 0;
      for (let i = 1; i < cap.length - 1; i++) {
        const a = cap[i - 1], b = cap[i], c = cap[i + 1];
        if (!a || !b || !c) throw Error('Missing knee profile point');
        turn = Math.max(turn, u.subVectors(b, a).angleTo(v.subVectors(c, b)));
      }
      expect(turn).toBeLessThan(Math.PI / 4);
    }
    expect(mesh.index.length).toBeGreaterThan(0);
    expect(reversed, `step ${String(step)}`).toBe(0);
  }
});
