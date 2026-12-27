/**
 * The trees as they stand (./species.ts, src/model/site): their wood grows as wood does, the leaves drawn outside the model sit on the model's own stems,
 * and no two neighbours are alike. The leaves themselves: grow.test.ts. That the wood is closed: src/model/closure.test.ts.
 */
import { Box3, Vector3 } from 'three';
import type { BufferGeometry, Matrix4 } from 'three';
import { describe, expect, it } from 'vitest';

import { collectStep } from '../build/kit.js';
import type { StepDef } from '../build/types.js';
import { roofGardenSteps } from '../model/roche-south/wallace-garden.js';
import { insideFootprint } from '../model/site/footprint.js';
import { parkTreesStep } from '../model/site/park.js';
import { CANTOR_PLANTS } from '../model/roofscape/roof-garden.js';
import { PARK_PLANTS } from '../model/site/park-trees.js';
import { ALLEE_PLANTS, GROVE_PLANTS, MAGNOLIA_PLANTS, alleesStep, groveTreesStep } from '../model/site/plaza-trees.js';
import { BED_PLANTS, grovesStep } from '../model/site/plaza.js';
import { limbs } from './branches.js';
import { CARD_INDICES, crown } from './crown.js';
import { CANTOR, LINDENS, MAGNOLIAS, PLANES, topOf } from './kinds.js';
import type { Kind } from './kinds.js';
import { PARK_KINDS, PARK_TOPS } from './park-kinds.js';
import { plantMatrix } from './plants.js';
import type { PlantedShape } from './plants.js';
import { ALLEE_LINDENS, BED_SHRUBS, CANTOR_TREES, FRONT_MAGNOLIAS, GROVE_PLANES, PARK_WOOD } from './species.js';
import type { Shape } from './species.js';
import { STREET_TREES } from './street-plan.js';

/** A kind's shapes as numbers and as meshes, and where they stand in the model. */
const SITE: readonly { readonly name: string; readonly kinds: readonly Kind[]; readonly shapes: readonly Shape[]; readonly plants: readonly PlantedShape[]; readonly step: StepDef }[] = [
  { name: 'planes', kinds: PLANES, shapes: GROVE_PLANES, plants: GROVE_PLANTS, step: groveTreesStep },
  { name: 'magnolias', kinds: MAGNOLIAS, shapes: FRONT_MAGNOLIAS, plants: MAGNOLIA_PLANTS, step: groveTreesStep },
  { name: 'lindens', kinds: LINDENS, shapes: ALLEE_LINDENS, plants: ALLEE_PLANTS, step: alleesStep },
  { name: 'park trees', kinds: PARK_KINDS, shapes: PARK_WOOD, plants: PARK_PLANTS, step: parkTreesStep },
];

const roof = roofGardenSteps.find(({ id }) => id === 'roof-garden');
if (roof === undefined) throw new Error('The roof garden step is missing.');
const KINDS = [...SITE, { name: 'Cantor trees', kinds: CANTOR, shapes: CANTOR_TREES, plants: CANTOR_PLANTS, step: roof }];

const highest = (g: BufferGeometry): number => {
  g.computeBoundingBox();
  return g.boundingBox?.max.y ?? NaN;
};

describe('the trees', () => {
  it('grow thinner outward from the foot, every branch on one that carries it', () => {
    for (const { name, kinds } of KINDS) {
      kinds.forEach((kind, k) => {
        const { at, from, radius, count } = kind.tree();
        const thick = Array.from({ length: count }, (_, n) => n).filter((n) => n > 0 && (radius[n] ?? 0) > (radius[from[n] ?? 0] ?? 0) + 1e-6);
        expect(thick, `${name} ${String(k)}: joints thicker than what they grew from`).toEqual([]);
        expect(Array.from(from).filter((p, n) => p >= n), 'a joint grown from a later one').toEqual([]);
        expect(from[0]).toBe(-1);
        expect(Math.hypot(at[0] ?? NaN, at[1] ?? NaN, at[2] ?? NaN)).toBe(0);
        // Every joint lies on a limb that starts at the stem or at a joint of another.
        const on = new Set(limbs(kind.tree()).flatMap((limb) => limb.joints));
        expect(on.size, `${name} ${String(k)}`).toBe(count);
      });
    }
  });

  it('stand no higher than src/planting/kinds.ts says, by which they are kept under the floor picker’s cuts', () => {
    for (const { name, kinds, shapes } of KINDS) {
      kinds.forEach((kind, k) => {
        const shape = shapes[k];
        if (shape === undefined) throw new Error(`${name} has no shape ${String(k)}.`);
        const top = Math.max(highest(shape.wood), highest(shape.mass));
        expect(topOf(kind), `${name} ${String(k)}`).toBeGreaterThan(top - 0.02);
        expect(topOf(kind), `${name} ${String(k)}`).toBeLessThan(top + 0.4);
      });
    }
    PARK_KINDS.forEach((kind, k) => { expect(PARK_TOPS[k], `park kind ${String(k)}`).toBeCloseTo(topOf(kind) + 0.005, 1); });
  });

  it('carry their leaves round the wood and the mass that stand in the model', () => {
    for (const { name, kinds, shapes } of KINDS) {
      kinds.forEach((kind, k) => {
        const mesh = crown(kind.tree(), kind.foliage, kind.habit.seed);
        const mass = shapes[k]?.mass;
        mass?.computeBoundingBox();
        const { min, max } = mass?.boundingBox ?? {};
        if (min === undefined || max === undefined) throw new Error(`${name} ${String(k)} has no mass.`);
        const { array } = mesh.parts.position;
        let out = 0;
        for (let v = 0; v < array.length; v += 3) {
          const [x = 0, y = 0, z = 0] = array.subarray(v, v + 3);
          if (x < min.x - 1.4 || x > max.x + 1.4 || y > max.y + 1.4 || z < min.z - 1.4 || z > max.z + 1.4) out += 1;
        }
        expect(out / (array.length / 3), `${name} ${String(k)}: share of the leaves 1.4 m outside the mass's box`).toBeLessThan(0.01);
      });
    }
  });

  it('are the model’s own trees, one stem and one mass each, where the leaf layer hangs its leaves', () => {
    const same = (a: Matrix4, b: Matrix4): boolean => a.elements.every((v, i) => Math.abs(v - (b.elements[i] ?? NaN)) < 1e-9);
    for (const { name, shapes, plants, step } of KINDS) {
      const { pieces } = collectStep(step);
      shapes.forEach((shape, k) => {
        const own = plants.filter((p) => p.shape === k);
        for (const [part, geometry] of [['stem', shape.wood], ['mass', shape.mass]] as const) {
          const set = pieces.filter((p) => p.geometry === geometry);
          expect(set.length, `${name} ${String(k)}: ${part}s in ${step.id}`).toBe(own.length);
          expect(set.filter((p, n) => { const plant = own[n]; return plant === undefined || !same(p.matrix, plantMatrix(plant)); }).length, `${name} ${String(k)}: ${part}s standing elsewhere`).toBe(0);
        }
      });
    }
    const beds = collectStep(grovesStep).pieces;
    BED_SHRUBS.forEach((mass, k) => { expect(beds.filter((p) => p.geometry === mass).length, `bed stretch ${String(k)}`).toBe(BED_PLANTS.filter((p) => p.shape === k).length); });
  });

  it('keep the four Cantor trees at their planned heights and spreads with their sprays fully open', () => {
    const sizes = [[5.2, 5.4], [4.4, 4.6], [3.4, 3.2], [4.4, 5]] as const;
    const crowns = CANTOR.map(({ tree, foliage, habit }) => crown(tree(), foliage, habit.seed));
    expect(CANTOR_PLANTS).toHaveLength(sizes.length);
    CANTOR_PLANTS.forEach((plant, k) => {
      const mesh = crowns[plant.shape];
      const size = sizes[k];
      if (mesh === undefined || size === undefined) throw new Error('Missing a Cantor crown or its size.');
      const box = new Box3(), vertex = new Vector3(), matrix = plantMatrix(plant);
      for (const i of mesh.index.subarray(0, mesh.cards * CARD_INDICES)) box.expandByPoint(vertex.fromArray(mesh.parts.position.array, 3 * i).applyMatrix4(matrix));
      expect(box.max.y - plant.y).toBeCloseTo(size[0], 2);
      expect(box.max.x - box.min.x).toBeCloseTo(size[1], 2);
      expect(box.max.z - box.min.z).toBeCloseTo(size[1], 2);
    });
  });

  it('are never the twin of the nearest of their kind, and at ground level stand clear of the museum', () => {
    const twins: string[] = [];
    for (const [name, plants] of [...KINDS.map(({ name, plants }) => [name, plants] as const), ['street trees', STREET_TREES] as const]) {
      plants.forEach((p, k) => {
        let [near, away] = [p, Infinity];
        plants.forEach((q, j) => {
          const d = Math.hypot(p.x - q.x, p.z - q.z);
          if (j !== k && d < away) [near, away] = [q, d];
        });
        const turned = Math.abs(((p.yaw - near.yaw + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
        const tint = Math.max(...[0, 1, 2].map((c) => Math.abs((p.tint?.[c] ?? 1) - (near.tint?.[c] ?? 1))));
        if (p.shape === near.shape && turned < 0.3 && Math.abs(p.scale - near.scale) < 0.03 && tint < 0.03) twins.push(`${name}: ${p.x.toFixed(1)}, ${p.z.toFixed(1)} and ${near.x.toFixed(1)}, ${near.z.toFixed(1)}`);
        if (away < 1.2) twins.push(`${name}: two stems ${away.toFixed(2)} m apart at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
        if (plants === CANTOR_PLANTS) return; // These stand on the building itself.
        // The magnolias stand in the bed's inner end, 1.3 m off the steps' block.
        for (let a = 0; a < 8; a += 1) {
          const [x, z] = [p.x + 1.1 * Math.cos((a * Math.PI) / 4), p.z + 1.1 * Math.sin((a * Math.PI) / 4)];
          if (insideFootprint(x, z)) twins.push(`${name}: a stem within 1.1 m of the museum at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`);
        }
      });
    }
    expect(twins).toEqual([]);
  });
});
