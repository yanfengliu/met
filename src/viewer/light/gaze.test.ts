/** The light the eye settles to (./gaze.ts), in a world of two rooms: a bright one before z = 0 and a dark one past it. */
import { Quaternion, Vector3 } from 'three';
import type { Ray } from 'three';
import { describe, expect, it } from 'vitest';

import type { FieldReader } from './field.js';
import { Gaze } from './gaze.js';

const BRIGHT = 1;
const DARK = 1 / 64;
/** The bright room's light is white, and the dark one's warm and no brighter for it. */
const WARM = [1.4, (1 - 0.2126 * 1.4 - 0.0722 * 0.5) / 0.7152, 0.5];
const rooms = { open: [BRIGHT, 0, 0, 0, BRIGHT, 0, 0, 0, BRIGHT, 0, 0, 0], read: (_x: number, _y: number, z: number) => new Float32Array(12).map((_, i) => (i % 4 === 0 ? (z > 0 ? BRIGHT : DARK * (WARM[i / 4] ?? 1)) : 0)) } as unknown as FieldReader;
const level = new Quaternion();
const back = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI);
/** Meets the dark room's far wall, or with the door shut the door. */
const until = (z: number) => (ray: Ray): number | null => { const t = (z - ray.origin.z) / ray.direction.z; return t > 0 ? t : null; };
const stops = (light: number): number => Math.log2(light);

describe('the light the eye settles to', () => {
  it('is the room\'s own, looking about inside it', () => {
    expect(new Gaze(rooms).light(new Vector3(0, 0, 5), back, () => null, 0, true)).toBeCloseTo(BRIGHT, 6);
    expect(new Gaze(rooms).light(new Vector3(0, 0, -5), level, until(-20), 0, true)).toBeCloseTo(DARK, 6);
  });

  it('is halfway, in stops, for an eye in the light looking into the dark, and the light\'s own before a shut door', () => {
    expect(stops(new Gaze(rooms).light(new Vector3(0, 0, 3), level, until(-20), 0, true))).toBeCloseTo(-3, 6);
    expect(new Gaze(rooms).light(new Vector3(0, 0, 3), level, until(0.01), 0, true)).toBeCloseTo(BRIGHT, 6);
  });

  it('has the colour of the lamps for an eye among them, and half of it, in stops, for one in daylight looking in', () => {
    const inside = new Gaze(rooms);
    inside.light(new Vector3(0, 0, -5), level, until(-20), 0, true);
    for (const [c, warm] of WARM.entries()) expect(inside.tint[c]).toBeCloseTo(stops(warm), 1);
    const [alone, before] = [new Gaze(rooms), new Gaze(rooms)];
    alone.light(new Vector3(0, 0, 5), back, () => null, 0, true);
    before.light(new Vector3(0, 0, 3), level, until(-20), 0, true);
    for (const c of [0, 1, 2] as const) expect(before.tint[c]).toBeCloseTo((alone.tint[c] + inside.tint[c]) / 2, 6);
  });

  it('reads a line each sixtieth of a second of the page\'s clock, whatever the frames', () => {
    for (const rate of [30, 60, 120]) {
      const gaze = new Gaze(rooms);
      const eye = new Vector3(0, 0, 3);
      gaze.light(eye, level, until(0.01), 0, true);
      // The door is gone: the five lines find the dark room within a twelfth of a second, one after another.
      let casts = 0;
      const open = (ray: Ray): number | null => { casts += 1; return until(-20)(ray); };
      let light = 0;
      for (let i = 0; i < rate / 10; i += 1) light = gaze.light(eye, level, open, 1 / rate, false, i === 0);
      expect(casts).toBe(5);
      expect(stops(light)).toBeCloseTo(-3, 6);
    }
  });

  it('casts nothing while eye and room stand still', () => {
    const gaze = new Gaze(rooms);
    let casts = 0;
    const meets = (ray: Ray): number | null => { casts += 1; return until(-20)(ray); };
    gaze.light(new Vector3(0, 0, 3), level, meets, 0, true);
    for (let i = 0; i < 60; i += 1) gaze.light(new Vector3(0, 0, 3), level, meets, 1 / 60, false);
    expect(casts).toBe(5);
    gaze.light(new Vector3(0, 0, 3.01), level, meets, 1 / 60, false);
    expect(casts).toBe(6);
  });
});
