/** The handset changes with the grip, and its display stays fixed to the glass in the right hand. */
import { Vector3 } from 'three';
import { expect, it } from 'vitest';
import { handFrame } from '../body/hand.js';
import { figureOf } from '../wear/figures.js';
import { heldPart, readingPoint } from '../wear/held.js';
import { blank } from './doing.js';
import { phoneLight } from './phone.js';
import { SLOT } from './slots.js';

it('keeps reading through a glance or a change of hands, then blends into the camera with the arms', () => {
  const d = blank();
  expect(phoneLight(d)).toBe(0);
  d.holdA = 1;
  for (const stance of ['touch', 'call', 'folded', 'hip', 'map'] as const) {
    d.stanceA = stance;
    expect(phoneLight(d)).toBe(0);
  }
  d.stanceA = 'phone';
  d.sit = 1;
  d.lookYaw = 0.6;
  d.stanceB = 'phoneTwo';
  for (const t of [0, 0.25, 0.5, 1]) {
    d.holdB = t;
    expect(phoneLight(d)).toBe(255);
  }
  d.sit = 0;
  d.stanceA = 'phoneTwo';
  d.stanceB = 'photo';
  d.holdA = 0.8;
  for (const oneHand of [false, true]) {
    d.oneHand = oneHand;
    d.holdB = 0.25;
    expect(phoneLight(d)).toBe(153 + 64 * 256);
    d.holdB = 1;
    expect(phoneLight(d)).toBe(255 * 256);
  }
});

it.each(['man', 'woman'] as const)('keeps the same display on all three meshes for a %s, clear of the earpiece and the back', (name) => {
  const { body } = figureOf(name), { along, thumb, back } = handFrame(body, 1);
  const right = new Vector3(...along).multiplyScalar(-0.8).addScaledVector(new Vector3(...thumb), 0.6);
  const up = new Vector3(...thumb).multiplyScalar(0.8).addScaledVector(new Vector3(...along), 0.6);
  const centre = new Vector3(...readingPoint('phone', body)), normal = new Vector3(...back).negate();
  const meshes = heldPart('phone', body);
  expect(meshes).toHaveLength(3);
  for (const [level, mesh] of meshes.entries()) {
    let front = 0, dark = 0;
    for (let i = 0; i < mesh.chart.length / 2; i++) {
      const u = (mesh.chart[2 * i] ?? 0) / 65535, v = (mesh.chart[2 * i + 1] ?? 0) / 65535;
      if (u === 0 && v === 0) {
        if (mesh.kind[4 * i + 3] === 3) dark++;
        continue;
      }
      const p = new Vector3().fromArray(mesh.position, 3 * i).sub(centre).multiplyScalar(1000);
      expect(mesh.kind[4 * i]).toBe(SLOT.prop);
      expect(mesh.kind[4 * i + 3]).toBe(3);
      expect((u - 0.5) * 66).toBeCloseTo(p.dot(right), 2);
      expect((v - 0.5) * 140).toBeCloseTo(p.dot(up), 2);
      if ((mesh.kind[4 * i + 2] ?? 0) / 255 > 0.44 + 0.4 * v) {
        expect(p.dot(normal)).toBeGreaterThan(name === 'man' ? 4.1 : 3.69);
        front++;
      }
    }
    expect(front).toBeGreaterThan(0);
    if (level === 0) expect(dark).toBeGreaterThan(0);
  }
  for (const prop of ['map', 'cup'] as const)
    for (const mesh of heldPart(prop, body)) expect(mesh.chart.some((n) => n !== 0)).toBe(false);
});
