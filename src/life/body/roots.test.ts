/**
 * The thumb had a bright cut where its open rim stuck out of the palm. At
 * medium detail the phone thumbnail and several curled nails faced the grip.
 * Check the actual Float32 triangles and the skin shader's nail marking.
 */
import { Box3, BufferGeometry, DoubleSide, Line3, Matrix4, Ray, Vector3 } from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { beforeAll, describe, expect, it } from 'vitest';
import { MeshBuilder } from '../draw/mesh.js';
import { figureOf, type FigureName } from '../wear/figures.js';
import { GRIPS, SUPPORT, hand, handFrame, type Grip } from './hand.js';

// Distinct hands used by cast/parts.ts. A visitor tapping with the left
// hand holds a phone in the right. A map needs two flat hands.
const hands = [
  ['left relaxed', 0, GRIPS.relaxed], ['left support', 0, SUPPORT], ['left tap', 0, GRIPS.tap], ['left flat', 0, GRIPS.flat],
  ['right relaxed', 1, GRIPS.relaxed], ['right tap', 1, GRIPS.tap], ['right phone', 1, GRIPS.phone],
  ['right round', 1, GRIPS.round], ['right flat', 1, GRIPS.flat], ['right canvas', 1, GRIPS.canvas], ['right cup', 1, GRIPS.cup],
] as const;

interface Vertex { p: Vector3; n: Vector3; nail: number }
type Face = [Vertex, Vertex, Vertex];
interface Shape { palm: Face[]; digits: Face[][]; leastFacing: number }

function shape(name: FigureName, side: 0 | 1, grip: Grip, stride: number): Shape {
  const { body, weights } = figureOf(name), out = new MeshBuilder();
  hand(out, body, weights, side, grip, 0, stride);
  const { position, normal, chart, index } = out.done(), frame = handFrame(body, side);
  const wrist = new Vector3(...frame.wrist), along = new Vector3(...frame.along);
  const across = new Vector3(...frame.thumb), back = new Vector3(...frame.back);
  const vertices = Array.from({ length: position.length / 3 }, (_, i) => {
    const v = new Vector3().fromArray(position, 3 * i).sub(wrist);
    return {
      p: new Vector3(v.dot(along), v.dot(across), v.dot(back)),
      n: new Vector3().fromArray(normal, 4 * i).normalize(),
      nail: (chart[2 * i + 1] ?? 0) / 65535,
    };
  });
  // Find the individual tubes by connectivity, independent of how many
  // rings or columns each has, and of triangle and vertex order.
  const parent = vertices.map((_, i) => i);
  const root = (i: number): number => {
    let next = parent[i];
    while (next !== undefined && next !== i) {
      i = next;
      next = parent[i];
    }
    return i;
  };
  for (let i = 0; i < index.length; i += 3) {
    const a = root(index[i] ?? -1);
    parent[root(index[i + 1] ?? -1)] = a;
    parent[root(index[i + 2] ?? -1)] = a;
  }
  const pieces = new Map<number, Face[]>();
  // Compare in world space. The two local hand frames have opposite handedness.
  const point = (i: number): Vector3 => new Vector3().fromArray(position, 3 * (index[i] ?? -1));
  let leastFacing = Infinity;
  for (let i = 0; i < index.length; i += 3) {
    const id = index[i] ?? -1, a = vertices[id], b = vertices[index[i + 1] ?? -1], c = vertices[index[i + 2] ?? -1];
    if (!a || !b || !c) throw new Error('Missing hand vertex');
    const p = point(i), face = point(i + 1).sub(p).cross(point(i + 2).sub(p)).normalize();
    leastFacing = Math.min(leastFacing, face.dot(a.n.clone().add(b.n).add(c.n).normalize()));
    const part = pieces.get(root(id)) ?? [];
    part.push([a, b, c]);
    pieces.set(root(id), part);
  }
  // Only the cuff reaches behind the wrist. The thumb lies closest to
  // the wrist and the four longer fingers run in order across the palm.
  const parts = [...pieces.values()].map(faces => {
    const box = new Box3();
    for (const face of faces) for (const v of face) box.expandByPoint(v.p);
    return { faces, box, centre: box.getCenter(new Vector3()) };
  });
  const palms = parts.filter(p => p.box.min.x < 0), palm = palms[0];
  if (!palm || palms.length !== 1) throw new Error('Expected one wrist opening');
  const fingers = parts.filter(p => p !== palm).sort((a, b) => a.centre.x - b.centre.x);
  const thumb = fingers.shift();
  if (!thumb || fingers.length !== (stride === 4 ? 1 : 4)) throw new Error('Missing thumb or fingers');
  fingers.sort((a, b) => b.centre.y - a.centre.y);
  return { palm: palm.faces, digits: [...fingers, thumb].map(p => p.faces), leastFacing };
}

// Weld the duplicate seam by position. Each open edge is used once.
function border(faces: Face[]): { a: Vector3; b: Vector3 }[] {
  const edges = new Map<string, { a: Vector3; b: Vector3; uses: number }>();
  for (const [a, b, c] of faces) {
    for (const [u, v] of [[a, b], [b, c], [c, a]] as const) {
      const key = [u.p.toArray().join('/'), v.p.toArray().join('/')].sort().join('|');
      const edge = edges.get(key) ?? { a: u.p, b: v.p, uses: 0 };
      if (++edge.uses > 2) throw new Error('More than two faces on a hand edge');
      edges.set(key, edge);
    }
  }
  return [...edges.values()].filter(e => e.uses === 1);
}

// Cast forward, away from the open cuff. Odd parity means inside. Two
// more directions resolve grazing hits, counting a shared edge only once.
const directions = [new Vector3(1, 0, 0), new Vector3(1, 0.13, 0.037).normalize(), new Vector3(1, -0.057, -0.091).normalize()];
function signedDistance(palm: MeshBVH, p: Vector3): number {
  const nearest = palm.closestPointToPoint(p);
  if (!nearest) throw new Error('Missing palm surface');
  let inside = 0;
  for (const dir of directions) {
    const hits = palm.raycast(new Ray(p, dir), DoubleSide).sort((a, b) => a.distance - b.distance);
    let crossings = 0, last = -Infinity;
    for (const hit of hits) {
      if (hit.distance - last > 1e-8) crossings++;
      last = hit.distance;
    }
    inside += crossings % 2;
  }
  return inside >= 2 ? -nearest.distance : nearest.distance;
}

// Clip to the midpoint of smoothstep(.45, .55, vChart.y) in surface-shader.ts.
// Weight the interpolated facing by the visible area of the plate so a seam
// duplicate or a more finely divided surface cannot bias the result.
function plate(faces: Face[]): Vector3 {
  const sum = new Vector3();
  for (const face of faces) {
    if (face.every(v => v.nail < 0.5)) continue;
    const polygon: Vertex[] = [];
    let a = face[2];
    for (const b of face) {
      if ((a.nail >= 0.5) !== (b.nail >= 0.5)) {
        const t = (0.5 - a.nail) / (b.nail - a.nail);
        polygon.push({ p: a.p.clone().lerp(b.p, t), n: a.n.clone().lerp(b.n, t), nail: 0.5 });
      }
      if (b.nail >= 0.5) polygon.push(b);
      a = b;
    }
    for (let j = 2; j < polygon.length; j++) {
      const u = polygon[0], v = polygon[j - 1], w = polygon[j];
      if (!u || !v || !w) throw new Error('Missing nail corner');
      const area = v.p.clone().sub(u.p).cross(w.p.clone().sub(u.p)).length() / 2;
      sum.addScaledVector(u.n.clone().add(v.n).add(w.n), area / 3);
    }
  }
  if (sum.lengthSq() === 0) throw new Error('Missing visible nail');
  return sum.normalize();
}

for (const name of ['man', 'woman'] as const) for (const [label, side, grip] of hands) {
  describe(name + ' ' + label, () => {
    let near: Shape, medium: Shape;
    beforeAll(() => {
      near = shape(name, side, grip, 1);
      medium = shape(name, side, grip, 2);
    });

    it.each([1, 2, 4])('buries each digit rim without folding the skin back at stride %i', stride => {
      const mesh = stride === 1 ? near : stride === 2 ? medium : shape(name, side, grip, stride);
      expect.soft(mesh.leastFacing, 'outward-facing triangles').toBeGreaterThan(0);
      const cuff = border(mesh.palm);
      expect(cuff.length).toBeGreaterThan(0);
      expect(cuff.every(({ a, b }) => a.x < 0 && b.x < 0)).toBe(true);
      const palm = new MeshBVH(new BufferGeometry().setFromPoints(mesh.palm.flat().map(v => v.p)));
      for (const [i, digit] of mesh.digits.entries()) {
        const rim = border(digit);
        expect(rim.length).toBeGreaterThan(0);
        const part = i === mesh.digits.length - 1 ? 'thumb' : stride === 4 ? 'fist' : ['index', 'middle', 'ring', 'little'][i];
        let worst = -Infinity;
        for (const { a, b } of rim) {
          // Even when both ends sit inside, a long chord can cross the thumb web.
          const edge = new Ray(a, b.clone().sub(a).normalize());
          expect.soft(palm.raycastFirst(edge, DoubleSide, 0, a.distanceTo(b)), part).toBeNull();
          worst = Math.max(worst, signedDistance(palm, a), signedDistance(palm, b));
        }
        expect.soft(worst * 1000, part).toBeLessThan(0);
      }
    });

    if (grip === GRIPS.flat || grip === GRIPS.cup) {
      it('separates the gripping fingers beyond the knuckles', () => {
        // Let the web reach a finger width past the longest knuckle.
        // On the open sheet the fingers used to merge almost to the tips.
        const limit = 0.116 * (name === 'man' ? 1 : 0.9), cut = new Line3();
        for (const mesh of [near, medium]) {
          const fingers = mesh.digits.slice(0, -1).map(digit => new MeshBVH(new BufferGeometry().setFromPoints(digit.flat().map(v => v.p))));
          for (const [i, finger] of fingers.entries()) {
            const next = fingers[i + 1];
            if (!next) continue;
            const joined = finger.bvhcast(next, new Matrix4(), {
              intersectsTriangles: (a, b) => a.intersectsTriangle(b, cut) && Math.max(cut.start.x, cut.end.x) > limit,
            });
            expect(joined, 'fingers joined beyond the web').toBe(false);
          }
        }
      });
    }

    if (grip === GRIPS.relaxed || grip === GRIPS.round || grip === SUPPORT || grip === GRIPS.tap) {
      it('keeps the distant fingers broad where they leave the palm', () => {
        // At seed 31 step 227 the hands of visitors 106 and 107 narrowed
        // to a few pixels. Sample through the first joint on either side.
        const fist = shape(name, side, grip, 4).digits[0];
        if (!fist) throw new Error('Missing distant fingers');
        const mesh = new MeshBVH(new BufferGeometry().setFromPoints(fist.flat().map(v => v.p)));
        const scale = name === 'man' ? 1 : 0.9;
        for (const y of [-0.018, 0, 0.018]) {
          const ray = new Ray(new Vector3(0.108, y, 0.04).multiplyScalar(scale), new Vector3(0, 0, -1));
          const [back, palm] = mesh.raycast(ray, DoubleSide).sort((a, b) => a.distance - b.distance);
          if (!back || !palm) throw new Error('Open knuckle section');
          expect(palm.distance - back.distance).toBeGreaterThan(0.014 * scale);
        }
      });
    }

    it('ends the near palm at the knuckles', () => {
      // A corner beyond the middle knuckle showed as a triangular flap
      // between the first two fingers of visitor 40 at seed 31, step 318.
      const scale = name === 'man' ? 1 : 0.9;
      expect(Math.max(...near.palm.flat().map(v => v.p.x / scale))).toBeLessThan(0.096);
    });

    it('keeps each medium nail on the same side as its near plate', () => {
      for (const [i, digit] of near.digits.entries()) {
        const other = medium.digits[i];
        if (!other) throw new Error('Missing medium digit');
        expect.soft(plate(digit).dot(plate(other)), ['index', 'middle', 'ring', 'little', 'thumb'][i]).toBeGreaterThan(0.65);
      }
    });
  });
}
