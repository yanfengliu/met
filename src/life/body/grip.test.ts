/** Check the relaxed fingertips and the surfaces of the gripping hand and phone in the build pose. */
import { BufferAttribute, BufferGeometry, DoubleSide, Line3, Matrix4, Ray, Triangle, Vector3 } from 'three';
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

it.each(['man', 'woman'] as const)('rounds all four relaxed fingers over the middle joints of a %s', (name) => {
  const { body, weights } = figureOf(name), size = name === 'man' ? 1 : 0.9;
  for (const side of [0, 1] as const) {
    const out = new MeshBuilder(), frame = handFrame(body, side);
    hand(out, body, weights, side, GRIPS.relaxed, 0, 1);
    const { position, index } = out.done(), count = position.length / 3, wrist = new Vector3(...frame.wrist);
    const along = new Vector3(...frame.along), across = new Vector3(...frame.thumb), back = new Vector3(...frame.back);
    const point = (i: number): Vector3 => new Vector3().fromArray(position, i * 3).sub(wrist).multiplyScalar(1000 / size);
    const normals = new Map<number, Vector3>(), fingers = new Set<number>();
    let worst = 0;
    for (let i = 0; i < index.length; i += 3) {
      const id = (j: number): number => index[i + (j % 3)] ?? 0;
      const a = point(id(0)), normal = point(id(1)).sub(a).cross(point(id(2)).sub(a)).normalize();
      for (let j = 0; j < 3; j++) {
        const u = id(j), v = id(j + 1), p = point(u), q = point(v);
        // Between palm and pads, compare faces across a finger, not around it.
        if (Math.min(p.dot(along), q.dot(along)) < 105 || Math.min(p.dot(back), q.dot(back)) < -37) continue;
        if (Math.abs(across.dot(q.clone().sub(p).normalize())) < 0.84) continue;
        const other = normals.get(v * count + u);
        if (!other) normals.set(u * count + v, normal);
        else {
          const centre = (p.dot(across) + q.dot(across)) / 2;
          fingers.add(centre < -18 ? 0 : centre < 0 ? 1 : centre < 18 ? 2 : 3);
          worst = Math.max(worst, normal.angleTo(other));
        }
      }
    }
    expect(fingers.size).toBe(4);
    // A relaxed finger can bend 40 degrees, but no single ridge should take it all.
    expect.soft(worst * 180 / Math.PI, 'turn over a knuckle in degrees').toBeLessThan(30);
  }
});

function expectOutward({ position, index, normal }: Mesh): void {
  const at = (i: number): Vector3 => new Vector3().fromArray(position, (index[i] ?? 0) * 3);
  const facing = (i: number): Vector3 => new Vector3().fromArray(normal, (index[i] ?? 0) * 4);
  let least = Infinity;
  for (let i = 0; i < index.length; i += 3) {
    const a = at(i), face = at(i + 1).sub(a).cross(at(i + 2).sub(a)).normalize();
    const shading = facing(i).add(facing(i + 1)).add(facing(i + 2)).normalize();
    least = Math.min(least, face.dot(shading));
  }
  expect(index.length).toBeGreaterThan(0);
  expect.soft(least, 'no face turns away from its shading normal').toBeGreaterThan(0);
}

it.each(['man', 'woman'] as const)('keeps the near palm and thumb web facing out on a relaxed hand of a %s', (name) => {
  const { body, weights } = figureOf(name);
  for (const side of [0, 1] as const) {
    const out = new MeshBuilder();
    hand(out, body, weights, side, GRIPS.relaxed, 0, 1);
    expectOutward(out.done());
  }
});

it.each(['man', 'woman'] as const)('keeps the curled fingers facing out and the canvas passage open on a %s', (name) => {
  const { body, weights } = figureOf(name), mm = name === 'man' ? 0.001 : 0.0009;
  for (const side of [0, 1] as const) {
    const frame = handFrame(body, side), across = new Vector3(...frame.thumb);
    const along = new Vector3(...frame.along), back = new Vector3(...frame.back);
    for (const every of [1, 2, 4]) {
      const out = new MeshBuilder();
      hand(out, body, weights, side, GRIPS.canvas, 0, every);
      const mesh = out.done();
      expectOutward(mesh);
      // A ray from the inside of a bent finger used to reach the far side of the palm.
      // Sight through the middle 12 mm of the folded handles, from little finger to thumb.
      const skin = surface(mesh);
      for (const x of [81, 87, 93]) {
        const start = new Vector3(...frame.wrist).addScaledVector(along, x * mm).addScaledVector(back, -22.5 * mm).addScaledVector(across, -60 * mm);
        expect.soft(skin.raycastFirst(new Ray(start, across), DoubleSide), `detail ${String(every)}, ${String(x)} mm`).toBeNull();
      }
    }
  }
});

it.each(['man', 'woman'] as const)('blends the relaxed %s palm into each knuckle without a shelf', (name) => {
  const { body, weights } = figureOf(name), mm = name === 'man' ? 0.001 : 0.0009;
  for (const side of [0, 1] as const) {
    const out = new MeshBuilder(), frame = handFrame(body, side);
    hand(out, body, weights, side, GRIPS.relaxed, 0, 1);
    const { position, normal, index } = out.done();
    const p = (i: number): Vector3 => new Vector3().fromArray(position, 3 * (index[i] ?? 0));
    const n = (i: number): Vector3 => new Vector3().fromArray(normal, 4 * (index[i] ?? 0));
    const faces = Array.from({ length: index.length / 3 }, (_, i) => new Triangle(p(i * 3), p(i * 3 + 1), p(i * 3 + 2)));
    const wrist = new Vector3(...frame.wrist), along = new Vector3(...frame.along), across = new Vector3(...frame.thumb), back = new Vector3(...frame.back);
    const ray = new Ray(new Vector3(), back.clone().negate()), hit = new Vector3();
    // Look down at the exposed skin, one millimetre at a time, across the seam between palm and finger.
    for (const [root, offset] of [[93, 28.5], [96, 8.5], [91, -11.5], [86, -29.5]] as const) {
      let last: Vector3 | undefined, turn = 0;
      for (let x = root - 10; x <= root + 12; x++) {
        ray.origin.copy(wrist).addScaledVector(along, x * mm).addScaledVector(across, offset * mm).addScaledVector(back, 0.06);
        let best = Infinity;
        const facing = new Vector3();
        for (const [i, triangle] of faces.entries()) {
          if (!ray.intersectTriangle(triangle.a, triangle.b, triangle.c, false, hit)) continue;
          const distance = ray.origin.distanceToSquared(hit);
          if (distance >= best) continue;
          best = distance;
          triangle.getInterpolation(hit, n(i * 3), n(i * 3 + 1), n(i * 3 + 2), facing);
        }
        if (!facing.lengthSq()) throw new Error('Missing surface on the back of the hand');
        if (last) turn = Math.max(turn, last.angleTo(facing));
        last = facing;
      }
      // A radius of 8 mm turns the normal about 7 degrees per millimetre.
      expect.soft(turn * 180 / Math.PI, `knuckle at ${String(offset)} mm`).toBeLessThan(8);
    }
  }
});
