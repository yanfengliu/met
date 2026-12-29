/** Check the relaxed fingertips and the surfaces of the gripping hand and phone in the build pose. */
import { BufferAttribute, BufferGeometry, Line3, Matrix4, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { describe, expect, it } from 'vitest';
import { MeshBuilder, type Mesh } from '../draw/mesh.js';
import { figureOf } from '../wear/figures.js';
import { heldPart, readingPoint } from '../wear/held.js';
import { GRIPS, hand, handFrame } from './hand.js';

function surface(mesh: Mesh, glass?: boolean): MeshBVH {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(mesh.position, 3));
  // The screen uses the second colour, and every triangle belongs to exactly one surface.
  const index = Array.from(mesh.index).filter((i) => glass === undefined || (mesh.kind[4 * i + 3] === 3) === glass);
  if (!index.length || index.length % 3 !== 0) throw new Error('Incomplete hand or phone');
  geometry.setIndex(index);
  return new MeshBVH(geometry);
}

describe.each(['man', 'woman'] as const)('phone grip, %s', (name) => {
  it('supports the phone from behind and around the rim with the thumb pad on the glass', () => {
    const { body, weights } = figureOf(name), phone = heldPart('phone', body);
    const { along, thumb, back } = handFrame(body, 1);
    const centre = new Vector3(...readingPoint('phone', body)), normal = new Vector3(...back).negate();
    const wide = new Vector3(...along).multiplyScalar(0.8).addScaledVector(new Vector3(...thumb), -0.6);
    const tall = new Vector3(...along).multiplyScalar(0.6).addScaledVector(new Vector3(...thumb), 0.8);
    expect(GRIPS.tapLeft).toBe(GRIPS.phone);
    for (const [level, every] of [1, 2, 4].entries()) {
      const device = phone[level];
      if (!device) throw new Error('Missing phone');
      const out = new MeshBuilder();
      hand(out, body, weights, 1, GRIPS.phone, 0, every);
      const skin = out.done(), fingers = surface(skin), shell = surface(device, false), glass = surface(device, true);
      const segment = new Line3();
      for (const part of [glass, shell]) {
        const cuts = fingers.bvhcast(part, new Matrix4(), { intersectsTriangles: (a, b) => a.intersectsTriangle(b, segment) });
        const p = segment.start.clone().sub(centre);
        expect(cuts, `detail ${String(every)}, ${part === glass ? 'glass' : 'case'} at ${String(p.dot(wide))} across, ${String(p.dot(normal))} out`).toBe(false);
      }
      if (every === 4) continue;
      const p = new Vector3(), delta = new Vector3();
      let pad = Infinity, rim = Infinity, support = Infinity, little = Infinity;
      for (let i = 0; i < skin.position.length; i += 3) {
        p.fromArray(skin.position, i);
        delta.subVectors(p, centre);
        const x = delta.dot(wide), z = delta.dot(normal);
        // The ring finger crosses the rim near the middle. The little finger must catch it lower down.
        if (x > 0.034 && delta.dot(tall) < -0.013 && z > -0.0045 && z < 0.0065) little = Math.min(little, shell.closestPointToPoint(p)?.distance ?? Infinity);
        if (every !== 1) continue;
        if (x < 0 && x > -0.026 && z > 0.004) pad = Math.min(pad, glass.closestPointToPoint(p)?.distance ?? Infinity);
        if (x >= 0.036 && Math.abs(z) < 0.005) rim = Math.min(rim, shell.closestPointToPoint(p)?.distance ?? Infinity);
        if (Math.abs(x) < 0.032 && z < -0.004) support = Math.min(support, shell.closestPointToPoint(p)?.distance ?? Infinity);
      }
      expect(little, 'little finger at the lower rim').toBeLessThan(0.003);
      if (every !== 1) continue;
      expect(pad).toBeLessThan(0.002);
      expect(rim).toBeLessThan(0.004);
      expect(support).toBeLessThan(0.004);
    }
  });
});

it.each(['man', 'woman'] as const)('leaves the relaxed right index a little more open than the left on the %s', (name) => {
  const { body, weights } = figureOf(name), scale = name === 'man' ? 1 : 0.9;
  // Only the two closest levels have separate fingers. Compare the pads in mirrored wrist frames, in full-size millimetres.
  for (const every of [1, 2]) {
    const tip = (side: 0 | 1) => {
      const out = new MeshBuilder(), frame = handFrame(body, side);
      hand(out, body, weights, side, GRIPS.relaxed, 0, every);
      const { position } = out.done(), wrist = new Vector3(...frame.wrist), p = new Vector3();
      const along = new Vector3(...frame.along), thumb = new Vector3(...frame.thumb), back = new Vector3(...frame.back);
      // Beyond the thumb and on its side of the gap to the middle finger, find where the index curls farthest into the palm.
      let pad: Vector3 | undefined;
      for (let i = 0; i < position.length; i += 3) {
        p.fromArray(position, i).sub(wrist).multiplyScalar(1000 / scale);
        if (p.dot(along) > 120 && p.dot(thumb) > 18 && (!pad || p.dot(back) < pad.dot(back))) pad = p.clone();
      }
      if (!pad) throw new Error('Missing index fingertip');
      return { reach: pad.dot(along), across: pad.dot(thumb) };
    };
    const left = tip(0), right = tip(1);
    expect(right.reach - left.reach).toBeGreaterThan(2);
    expect(right.reach - left.reach).toBeLessThan(8);
    expect(right.across - left.across).toBeGreaterThan(2);
    expect(right.across - left.across).toBeLessThan(5);
  }
});
