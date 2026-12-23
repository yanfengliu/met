/** Measure both Philae capitals in the finished display. The 66 cm measurement is at the foot. */
import { Vector3 } from 'three';
import { expect, it } from 'vitest';

import { attributeProblems, openAlong } from '../lib/check.js';
import { stepArtworks } from './place.js';
import { dendurSpace } from './spaces-a.js';

it('gives both capitals a circular foot, flared bell, cut leaves and distinct damaged rims', () => {
  const { pieces } = stepArtworks(dendurSpace);
  const crowns = new Set<number>();
  for (const id of [551889, 551890]) {
    const stone = pieces[dendurSpace.placements.findIndex((p) => p.id === id)]?.[0];
    if (!stone) throw new Error('Missing capital');
    const form = stone.geometry;
    expect(attributeProblems(form)).toEqual([]);
    expect(openAlong(form, new Vector3(0, 1, 0))).toBeNull();
    const pos = form.getAttribute('position');
    const scale = new Vector3().setFromMatrixScale(stone.matrix);
    const foot: number[] = [], lowerLeaves: number[] = [], crown: number[] = [];
    const bed = new Set<number>();
    let height = 0;
    for (let i = 0; i < pos.count; i++) {
      const p = new Vector3().fromBufferAttribute(pos, i).multiply(scale);
      const r = Math.hypot(p.x, p.z);
      if (p.y === 0 && r > .1) foot.push(r);
      if (p.y > .26 && p.y < .34) lowerLeaves.push(r);
      if (p.y > .72) crown.push(r);
      if (p.y > .85 && r < .25) bed.add(Math.round(1000 * r));
      height = Math.max(height, p.y);
    }
    expect(height).toBeCloseTo(.9);
    expect(foot.length).toBeGreaterThan(90);
    expect(Math.max(...foot) - Math.min(...foot)).toBeLessThan(.025);
    expect(Math.max(...foot)).toBeCloseTo(.33, 4);
    expect(Math.max(...lowerLeaves) - Math.min(...lowerLeaves)).toBeGreaterThan(.06);
    expect(Math.max(...crown)).toBeGreaterThan(.41);
    // The broken bed goes up and down: rings of at least five different radii lie within a hand of the rim's height.
    expect(bed.size).toBeGreaterThan(4);
    crowns.add(Math.max(...crown));
  }
  expect(crowns.size).toBe(2);
});
