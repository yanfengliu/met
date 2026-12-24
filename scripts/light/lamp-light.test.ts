/** The listed lamps' light on known places, without a building: what falls off how, and which lamps the page draws itself. */
import { describe, expect, it } from 'vitest';

import { HALL_WEST_Z, SECOND } from '../../src/model/hunt/dims.js';
import { HALL_CAP } from '../../src/model/hunt/stair-dims.js';
import { STRIP, UPLIGHTS } from '../../src/model/hunt/uplights.js';
import type { Lamp } from '../../src/model/lamps.js';
import { LampLight } from './lamp-light.js';
import { Random } from './random.js';
import type { Tracer } from './tracer.js';

/** Nothing in the way, and no glass. */
const open = { clear: () => true, tint: new Float32Array([1, 1, 1]) } as unknown as Tracer;
const LAMP: Lamp = { x: 0, y: 3, z: 0, colour: '#ffffff', lumens: 4 * Math.PI * 10_000, radius: 0.05 };

const under = (lamp: Lamp, y: number, x = 0): number => {
  const light = new LampLight(open, [lamp], 1);
  light.on(x, y, 0, 0, 1, 0, new Random(1));
  return light.lit[1] ?? 0;
};
const inTheAir = (lamp: Lamp, y: number): number => {
  let sum = 0;
  new LampLight(open, [lamp], 1).seenFrom(0, y, 0, (_, g) => { sum += g; });
  return sum;
};

describe('a listed lamp', () => {
  it('gives a floor its candelas over the distance squared, and the air above as much from every side', () => {
    // One candela for each unit of light at a metre: 1/4 at two metres, over pi for a white surface's brightness.
    expect(under(LAMP, 1)).toBeCloseTo(1 / 4 / Math.PI, 6);
    expect(under(LAMP, 1) / under(LAMP, 0)).toBeCloseTo(9 / 4, 6);
    expect(inTheAir(LAMP, 1)).toBeCloseTo(1 / 4 / (4 * Math.PI), 6);
  });

  it('that the page draws itself lights what its rays meet but adds nothing to the light field directly', () => {
    const live: Lamp = { ...LAMP, live: true };
    expect(under(live, 1)).toBeCloseTo(under(LAMP, 1), 9);
    expect(inTheAir(live, 1)).toBe(0);
  });

  it('whose beam fades has no edge, is brightest in its middle and gives out all its lumens', () => {
    const angle = 0.2, rim = 3 * Math.tan(angle);
    const beam: Lamp = { ...LAMP, aim: [0, 0, 0], angle, lumens: 5000 }, soft: Lamp = { ...beam, fades: true };
    // Lumens on the floor three metres below, ring by ring.
    const gives = (lamp: Lamp): number => {
      let sum = 0;
      for (let i = 0; i < 400; i += 1) sum += under(lamp, 0, ((i + 0.5) / 400) * rim) * Math.PI * 10_000 * 2 * Math.PI * ((i + 0.5) / 400) * rim * (rim / 400);
      return sum;
    };
    expect(gives(soft) / soft.lumens).toBeGreaterThan(0.98);
    expect(gives(soft) / soft.lumens).toBeLessThan(1.02);
    expect(under(soft, 0) / under(beam, 0)).toBeCloseTo(2.5, 3);
    // Halfway out it still has two thirds and near the rim next to nothing. A wide beam that does not fade keeps its strength over most of its breadth.
    expect(under(soft, 0, rim / 2) / under(soft, 0)).toBeCloseTo(0.65, 1);
    expect(under(soft, 0, rim * 0.95) / under(soft, 0)).toBeLessThan(0.04);
    const wide: Lamp = { ...beam, angle: 0.5 }, out = 0.7 * 3 * Math.tan(0.5), slant = Math.cos(Math.atan(out / 3)) ** 3;
    expect(under(wide, 0, out) / under(wide, 0) / slant).toBeCloseTo(1, 3);
    expect(under({ ...wide, fades: true }, 0, out) / under({ ...wide, fades: true }, 0) / slant).toBeLessThan(0.4);
  });
});

describe('the strips on the stair arch’s caps', () => {
  it('lie on the caps, clear of the wall, and are the only lamps the page draws', () => {
    expect(UPLIGHTS).toHaveLength(4);
    for (const { x, y, z, live } of UPLIGHTS) {
      expect(live).toBe(true);
      expect(Math.abs(x)).toBeGreaterThan(STRIP.from);
      expect(Math.abs(x)).toBeLessThan(STRIP.to);
      expect(y - SECOND - HALL_CAP.top).toBeGreaterThan(0);
      expect(y - SECOND - HALL_CAP.top).toBeLessThan(0.1);
      expect(z - HALL_WEST_Z).toBeGreaterThan(0.3);
      expect(z - HALL_WEST_Z).toBeLessThan(0.33 + HALL_CAP.out);
    }
  });
});
