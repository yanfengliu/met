/** The five Great Hall arrangements as placed: each in the vessel under it, clear of the niche it stands in, and every petal, leaf and stem a closed solid. */
import { Color, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { collectStep } from '../../build/kit.js';
import { attributeProblems, boxOf, openAlong, triangles } from '../lib/check.js';
import { inwardAlong, partVolumes } from '../lib/facing.js';
import { MAIN } from './dims.js';
import { DESK_BOUQUET, NICHE_BOUQUET } from './flowers.js';
import { HALL_NICHE } from './hall.js';
import { fitoutSteps, greatHallDesk1970Steps, nicheUrn, URN, URN_OUT } from './hall-fitout.js';
import { DESK } from './information-desk.js';
import { hunt } from './materials.js';

const fitout = fitoutSteps.flatMap((step) => collectStep(step).pieces);
const desk = greatHallDesk1970Steps.flatMap((step) => collectStep(step).pieces);
const inNiches = fitout.filter((p) => p.material === hunt.flowers);
const onDesk = desk.filter((p) => p.material === hunt.flowers);
const pieces = [...inNiches, ...onDesk];
const shapes = [...new Set(pieces.map((p) => p.geometry))];

/** Every corner of a geometry, in its own frame. */
function corners(geometry: (typeof pieces)[number]['geometry']): Vector3[] {
  const p = geometry.getAttribute('position');
  return Array.from({ length: p.count }, (_, i) => new Vector3().fromBufferAttribute(p, i));
}

describe('Great Hall arrangements', () => {
  it('shares the niche geometry, with one wider arrangement at the desk and one vertex-coloured material', () => {
    expect(inNiches).toHaveLength(4);
    expect(onDesk).toHaveLength(1);
    expect(pieces.every((p) => p.tag === null && p.matrix.determinant() > 0)).toBe(true);
    expect(shapes).toHaveLength(2);
    expect(pieces.reduce((sum, p) => sum + triangles(p.geometry), 0)).toBeLessThanOrEqual(36_500);
    expect(hunt.flowers.vertexColors).toBe(true);
    for (const shape of shapes) {
      const colour = shape.getAttribute('color');
      expect(colour.count).toBe(shape.getAttribute('position').count);
      expect(colour.array.every((value) => value >= 0 && value <= 1)).toBe(true);
      const hues = new Set<number>();
      const pigment = new Color();
      for (let i = 0; i < colour.count; i++) hues.add(pigment.fromBufferAttribute(colour, i).getHex());
      expect(hues.size).toBeGreaterThanOrEqual(6);
    }
  });

  it('plants each niche’s stems in its urn, and lets nothing else pass through the urn', () => {
    const urns = fitout.filter((p) => p.geometry === nicheUrn());
    expect(urns).toHaveLength(4);
    for (const p of inNiches) {
      const mouth = new Vector3().setFromMatrixPosition(p.matrix);
      const urn = urns.find((v) => v.matrix.elements[12] === mouth.x && v.matrix.elements[14] === mouth.z);
      expect(urn?.matrix.elements[13]).toBeCloseTo(mouth.y - URN.height, 6);
    }
    // Under the lip a corner is a stem's, inside the mouth and off its floor, or hangs outside, clear of the urn at its own height.
    const shape = inNiches[0]?.geometry;
    if (shape === undefined) throw new Error('no arrangement');
    const low = corners(shape).filter((v) => v.y < 0);
    const inside = low.filter((v) => Math.hypot(v.x, v.z) < URN.mouth - 0.035);
    expect(inside.length).toBeGreaterThan(0);
    for (const v of inside) expect(v.y).toBeGreaterThan(URN.floor - URN.height);
    const outline = corners(nicheUrn()).map((v) => ({ y: v.y - URN.height, r: Math.hypot(v.x, v.z) }));
    for (const v of low) {
      if (inside.includes(v)) continue;
      const beside = Math.max(...outline.filter(({ y }) => Math.abs(y - v.y) < 0.06).map(({ r }) => r));
      expect(Math.hypot(v.x, v.z)).toBeGreaterThan(beside);
    }
  });

  it('keeps each niche’s flowers inside the opening while they stand in it, and off its back', () => {
    const shape = inNiches[0]?.geometry;
    if (shape === undefined) throw new Error('no arrangement');
    const { half, sill, crown, depth } = HALL_NICHE;
    // The plane of the moulding round the niche, and where its round head begins, in the arrangement's frame.
    const front = HALL_NICHE.front - URN_OUT;
    const spring = crown - half - sill - URN.height;
    for (const { x, y, z } of corners(shape)) {
      expect(z).toBeGreaterThan(-depth - URN_OUT + 0.1);
      expect(z).toBeLessThan(NICHE_BOUQUET.forward + 0.1);
      expect(Math.abs(x)).toBeLessThan(NICHE_BOUQUET.spread + 0.1);
      if (z < front) expect(y < spring ? Math.abs(x) : Math.hypot(x, y - spring)).toBeLessThan(half);
    }
  });

  it('stands the desk’s branches in the mouth of the vase, over the counter all round', () => {
    const [piece] = onDesk;
    if (piece === undefined) throw new Error('no arrangement on the desk');
    const foot = piece.matrix.elements[13] - MAIN;
    // The mouth is 0.12 m deep, and 0.25 m from the axis to its narrowest face.
    expect(foot).toBeGreaterThan(DESK.mouth - 0.14);
    expect(foot).toBeLessThan(DESK.mouth - 0.1);
    for (const v of corners(piece.geometry)) {
      if (foot + v.y < DESK.mouth) expect(Math.hypot(v.x, v.z)).toBeLessThan(0.25);
    }
    const { min, max } = boxOf(piece.geometry);
    expect(Math.max(-min[0], max[0], -min[2], max[2])).toBeLessThan(DESK_BOUQUET.reach + 0.15);
    expect(max[1]).toBeGreaterThan(DESK_BOUQUET.rise);
  });

  it('closes and faces out on stems, leaves and petals', () => {
    const up = new Vector3(0, 1, 0);
    for (const shape of shapes) {
      expect(attributeProblems(shape)).toEqual([]);
      expect(openAlong(shape, up)).toBeNull();
      expect(inwardAlong(shape, up, 64).worst).toBeLessThan(0.02);
      const parts = partVolumes(shape, up);
      expect(parts.length).toBeGreaterThan(1);
      expect(parts.filter((part) => part.volume <= part.noise)).toEqual([]);
    }
  });
});
