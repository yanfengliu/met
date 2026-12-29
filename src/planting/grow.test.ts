/**
 * What the planting's worker grows (./grow.ts): the same bytes every time, in arrays a message can hand over whole, and sound as meshes. The page's own
 * fallback grows them the same way, so a page without workers shows the same trees.
 */
import { InstancedMesh, Line3, Vector3 } from 'three';
import type { BufferGeometry } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';

import type { Arrays } from './arrays.js';
import { CARD_INDICES } from './crown.js';
import type { CrownMesh } from './crown.js';
import { grow, transferables } from './grow.js';
import type { Grown } from './grow.js';
import { ATLAS_ACROSS, ATLAS_UP } from './leaf-atlas.js';
import { SHARES } from './leaf-layer.js';
import { OPEN_TWIGS_TO, keepAt } from './leaf-material.js';
import { OPEN, PARK_KINDS } from './park-kinds.js';
import { Planting } from './planting.js';
import { Sight } from './sight.js';

type Typed = Float32Array | Int8Array | Uint8Array | Uint16Array | Uint32Array;

/** Every value of a tree of plain objects by its path; a value of any other kind is named as such. */
function leavesOf(value: unknown, path = '', out = new Map<string, unknown>()): Map<string, unknown> {
  if (typeof value !== 'object' || value === null || ArrayBuffer.isView(value)) return out.set(path, value);
  const kind: unknown = Object.getPrototypeOf(value);
  if (kind !== Object.prototype && kind !== Array.prototype) return out.set(path, `an object of another kind, ${value.constructor.name}`);
  for (const [key, held] of Object.entries(value)) leavesOf(held, `${path}/${key}`, out);
  return out;
}

const bytes = (a: Typed): Buffer => Buffer.from(a.buffer, a.byteOffset, a.byteLength);
const isTyped = (v: unknown): v is Typed => ArrayBuffer.isView(v);

/** Where two growths differ. */
function differences(a: Grown, b: Grown): string[] {
  const [first, second] = [leavesOf(a), leavesOf(b)];
  const paths = [...new Set([...first.keys(), ...second.keys()])];
  return paths.filter((path) => {
    const [u, v] = [first.get(path), second.get(path)];
    return isTyped(u) && isTyped(v) ? u.constructor !== v.constructor || !bytes(u).equals(bytes(v)) : !Object.is(u, v);
  });
}

function meshes(grown: Grown): [string, Arrays][] {
  const { leaves, round: { ground }, street } = grown;
  const crowns = Object.entries(leaves).flatMap(([kind, list]) => (list as readonly CrownMesh[]).map((mesh, k): [string, Arrays] => [`${kind} ${String(k)}`, mesh]));
  return [...crowns, ...Object.entries(ground) as [string, Arrays][], ...street.vehicles.map((mesh, k): [string, Arrays] => [`vehicle ${String(k)}`, mesh]), ['far curb', street.curb], ['lamps', street.lamps], ['plain car', street.plain]];
}

let grown: Grown;
beforeAll(() => {
  grown = grow();
}, 60_000);

describe('the planting as it is grown', () => {
  it('is the same, byte for byte, every time', () => {
    expect(differences(grown, grow())).toEqual([]);
  });

  it('is plain arrays and numbers that a message hands over whole, each buffer once', () => {
    const values = [...leavesOf(grown)];
    expect(values.filter(([, v]) => typeof v === 'string' || typeof v === 'function' || typeof v === 'symbol').map(([path, v]) => `${path}: ${String(v)}`)).toEqual([]);
    const buffers = transferables(grown);
    expect(new Set(buffers).size).toBe(buffers.length);
    const held = new Set(values.flatMap(([, v]) => (isTyped(v) ? [v.buffer] : [])));
    expect(held).toEqual(new Set(buffers));
    // No array drags a larger buffer along.
    const loose = values.filter(([, v]) => isTyped(v) && v.byteLength !== v.buffer.byteLength).map(([path]) => path);
    expect(loose).toEqual([]);

    const again = grow();
    const sent = structuredClone(again, { transfer: transferables(again) });
    expect(differences(grown, sent)).toEqual([]);
    expect([...leavesOf(again).values()].filter((v) => isTyped(v) && v.byteLength > 0)).toEqual([]);
  });

  it('is made of finite numbers, indices that name a vertex, and balls that hold their mesh', () => {
    const problems: string[] = [];
    for (const [path, v] of leavesOf(grown)) if (v instanceof Float32Array && !v.every(Number.isFinite)) problems.push(`${path} holds a number that is none`);
    for (const [name, { parts, index, ball }] of meshes(grown)) {
      const { array } = parts.position;
      const vertices = array.length / 3;
      if (index.length % 3 !== 0 || !index.every((i) => i < vertices)) problems.push(`${name}: an index past its ${String(vertices)} vertices`);
      for (const [part, { array: numbers, size }] of Object.entries(parts)) if (numbers.length !== vertices * size) problems.push(`${name}: ${part} for ${String(numbers.length / size)} of ${String(vertices)} vertices`);
      const [x, y, z, r] = ball;
      let far = 0;
      for (let k = 0; k < array.length; k += 3) far = Math.max(far, Math.hypot((array[k] ?? 0) - x, (array[k + 1] ?? 0) - y, (array[k + 2] ?? 0) - z));
      if (far > r + 1e-3) problems.push(`${name}: a vertex ${(far - r).toFixed(3)} m outside its ball`);
    }
    expect(problems).toEqual([]);
  });

  it('joins every park spray to a visible twig in the full crown at rest', () => {
    expect(PARK_KINDS.length).toBeGreaterThan(0);
    expect(grown.leaves.park).toHaveLength(PARK_KINDS.length);
    const atlas = grown.pictures.atlas;
    grown.leaves.park.forEach(({ cards, parts, index, indices }, k) => {
      const name = `park kind ${String(k)}`, first = cards * CARD_INDICES, uv = parts['uv']?.array;
      if (!uv || !cards) throw new Error(`${name} has no textured sprays`);
      expect(cards, name).toBe(PARK_KINDS[k]?.foliage.sprays);
      expect(indices, name).toBeGreaterThan(first);
      expect(indices, name).toBeLessThanOrEqual(index.length);
      expect((indices - first) % 18, name).toBe(0);
      // Read the two triangular rings from the six triangles actually drawn per segment.
      const at = (i: number): Vector3 => new Vector3().fromArray(parts.position.array, 3 * (index[i] ?? -1));
      const centre = (i: number): Vector3 => at(i).add(at(i + 6)).add(at(i + 12)).multiplyScalar(1 / 3);
      const twigs: Line3[] = [];
      for (let i = first; i < indices; i += 18) twigs.push(new Line3(centre(i), centre(i + 5)));
      const near = new Vector3();
      let hidden = 0, loose = 0;
      for (let i = 1; i < first; i += CARD_INDICES) {
        // The bottom middle vertex carries the stalk. It must be inside the painted outline (leaf-atlas.ts).
        const j = (index[i] ?? -1) * 2;
        const x = Math.floor((uv[j] ?? -1) * ATLAS_ACROSS), y = Math.floor((uv[j + 1] ?? -1) * ATLAS_UP);
        const pixel = 4 * (y * ATLAS_ACROSS + x);
        if ((atlas[pixel + 3] ?? 0) < 128 || (atlas[pixel + 2] ?? 255) > 30) hidden++;
        // Allow 0.1 mm for rounding the centres, well inside the thinnest 4 mm twig.
        const foot = at(i);
        if (!twigs.some((line) => foot.distanceToSquared(line.closestPointToPoint(foot, true, near)) < 1e-8)) loose++;
      }
      expect({ hidden, loose }, name).toEqual({ hidden: 0, loose: 0 });
    });
  });

  it('keeps the fine wood under the open park tree through its second draw and nowhere else beyond the first', () => {
    const scene = new Planting(new Sight(), grown.leaves, [], []);
    grown.leaves.park.forEach(({ cards, indices, index }, kind) => {
      const wood = index.subarray(cards * CARD_INDICES, indices);
      SHARES.wide.forEach((share, level) => {
        const name = `park-trees-${String(kind)}#${String(level)}`;
        const call = scene.getObjectByName(name);
        if (!(call instanceof InstancedMesh)) throw new Error(name);
        const geometry: BufferGeometry = (call as InstancedMesh).geometry;
        const leaves = Math.ceil(share * cards) * CARD_INDICES;
        const twigs = level === 0 || (kind === OPEN && level === 1);
        expect(geometry.drawRange.count, name).toBe(leaves + (twigs ? wood.length : 0));
        if (!twigs) return;
        const drawn = geometry.getIndex();
        if (!drawn) throw new Error(name);
        expect(wood.every((v, i) => drawn.getX(leaves + i) === v), name).toBe(true);
        expect(geometry.getAttribute('tone').getX(wood[0] ?? -1), name).toBe(kind === OPEN ? 1 : 0);
      });
    });
    expect(keepAt(OPEN_TWIGS_TO)).toBeGreaterThan(SHARES.wide[2]);
  });

  it('shuffles each crown’s cards, so that the first tenth of them already spans the crown', () => {
    for (const [kind, list] of Object.entries(grown.leaves) as [string, readonly CrownMesh[]][]) {
      list.forEach(({ parts, index, cards }, k) => {
        expect(cards * CARD_INDICES, `${kind} ${String(k)}`).toBeLessThanOrEqual(index.length);
        const spans = [0.1, 1].map((share) => {
          const [low, high] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
          for (const i of index.subarray(0, Math.ceil(cards * share) * CARD_INDICES)) {
            for (let axis = 0; axis < 3; axis += 1) {
              const v = parts.position.array[3 * i + axis] ?? 0;
              low[axis] = Math.min(low[axis] ?? v, v);
              high[axis] = Math.max(high[axis] ?? v, v);
            }
          }
          return high.map((v, axis) => v - (low[axis] ?? 0));
        });
        spans[0]?.forEach((span, axis) => { expect(span / (spans[1]?.[axis] ?? 1), `${kind} ${String(k)}, axis ${String(axis)}`).toBeGreaterThan(0.72); });
      });
    }
  });
});
