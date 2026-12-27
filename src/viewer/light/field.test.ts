import { describe, expect, it } from 'vitest';

import { FIELD_BAKE, FIELD_GRIDS, FIELD_OPEN } from './field-shape.js';
import { FieldReader, PROBE_FLOATS, WORDS, decodeProbe, encodeProbe, facing, packShared, packed, probesOf } from './field.js';
import type { Grid } from './field.js';
import { loadField } from './light-field.js';
import { packWords, unpackWords } from './pack.js';

/** A field of one grid whose every probe says `light(x)`. */
function field(grid: Grid, light: (x: number, y: number, z: number) => number[]): FieldReader {
  const texels = new Uint32Array(probesOf(grid) * WORDS);
  for (let i = 0; i < probesOf(grid); i += 1) {
    const [nx, ny] = grid.size;
    encodeProbe(light(i % nx, Math.floor(i / nx) % ny, Math.floor(i / (nx * ny))), texels, i * WORDS);
  }
  return FieldReader.of({ grids: [grid], texels, open: FIELD_OPEN });
}
const FAR = [1.5, 1.5, 1.5, 1.5, 1.5, 1.5];
const even = (v: number): number[] => [v, 0, 0, 0, v, 0, 0, 0, v, 0, 0, 0];

describe('one probe in four words', () => {
  it('comes back within its steps: light in 1 part of 256, leans in 1 of 127, distances in 1 of 15', () => {
    const p = [0.041, 0.31, -0.82, 0.05, 0.037, 0.2, -0.7, 0.01, 0.022, 0, -1, 0, 0, 0.35, 1.5, 0.9, 1.5, 0.02];
    const words = new Uint32Array(WORDS);
    const back = new Float32Array(PROBE_FLOATS);
    encodeProbe(p, words, 0);
    decodeProbe(words, 0, back);
    p.forEach((v, i) => {
      const step = i >= 12 ? 0.05 : i % 4 === 0 ? 0.041 / 256 : 0.5 / 127;
      expect(Math.abs((back[i] ?? 0) - v), `number ${String(i)}`).toBeLessThanOrEqual(step + 1e-6);
    });
  });
  it('keeps black black and clamps what is too bright', () => {
    expect(packShared(0, 0, 0)).toBe(0);
    const words = new Uint32Array(WORDS);
    const back = new Float32Array(PROBE_FLOATS);
    encodeProbe([1e9, ...even(1).slice(1), ...FAR], words, 0);
    decodeProbe(words, 0, back);
    expect(back[0]).toBeGreaterThan(60_000);
  });
});

describe('the light on a surface', () => {
  it('is the mean in even light, whichever way it faces, and four times the mean square to one beam', () => {
    for (const [x, y, z] of [[0, 1, 0], [1, 0, 0], [0, 0, -1]] as const) expect(facing(0.7, 0, 0, 0, x, y, z)).toBeCloseTo(0.7, 6);
    expect(facing(1, 0, 1, 0, 0, 1, 0)).toBeCloseTo(4, 5);
    expect(facing(1, 0, 1, 0, 0, -1, 0)).toBe(0);
  });
  it('is read between probes as they say', () => {
    const grid: Grid = { origin: [0, 0, 0], spacing: [1, 1, 1], size: [4, 4, 4], below: 0 };
    const out = new Float32Array(3);
    field(grid, (x) => [...even(1 + x), ...FAR]).irradiance(1.5, 1.5, 1.5, 0, 0, 1, out);
    expect(out[1]).toBeCloseTo(2.5, 1);
  });
  it('comes from a grid\'s lowest probes down through the floor they stand over, and from open air under that', () => {
    const grid: Grid = { origin: [0, 1, 0], spacing: [1, 1, 1], size: [4, 4, 4], below: 0.9 };
    const room = field(grid, (_x, y) => [...even(5 + y), ...FAR]);
    const out = new Float32Array(3);
    room.irradiance(1.5, 0.45, 1.5, 0, 1, 0, out);
    expect(out[1]).toBeCloseTo(5, 1);
    room.irradiance(1.5, 0.05, 1.5, 0, 1, 0, out);
    expect(out[1]).toBeLessThan(2);
  });
  it('does not come through a wall: a probe that sees less far than the point does not answer for it', () => {
    const grid: Grid = { origin: [0, 0, 0], spacing: [1, 1, 1], size: [4, 4, 4], below: 0 };
    // A wall at x 1.4: the bright side's probes at 0 and 1 see 0.4 toward it, the dark side's at 2 and 3 see 0.6 back.
    const room = field(grid, (x) => (x < 1.4 ? [...even(10), 1.5, x === 1 ? 0.4 : 1.4, 1.5, 1.5, 1.5, 1.5] : [...even(0.1), x === 2 ? 0.6 : 1.5, 1.5, 1.5, 1.5, 1.5, 1.5]));
    const out = new Float32Array(3);
    room.irradiance(1.5, 1.5, 1.5, 1, 0, 0, out);
    expect(out[1]).toBeLessThan(0.12);
    room.irradiance(1.3, 1.5, 1.5, -1, 0, 0, out);
    expect(out[1]).toBeGreaterThan(9.5);
  });
  it('comes from the probe that is least hidden, where none sees the place', () => {
    const grid: Grid = { origin: [0, 0, 0], spacing: [1, 1, 1], size: [4, 4, 4], below: 0 };
    // Every probe is buried but the one at (1, 1, 1), which sees a third of a step.
    const room = field(grid, (x, y, z) => (x === 1 && y === 1 && z === 1 ? [...even(3), 1.5, 0.3, 1.5, 1.5, 1.5, 1.5] : [...even(0.1), 0, 0, 0, 0, 0, 0]));
    const out = new Float32Array(3);
    room.irradiance(1.55, 1.2, 1.2, 0, 0, 0, out);
    expect(out[1]).toBeGreaterThan(2);
  });
});

describe('the traced field', () => {
  it('unpacks to the probes that were packed', () => {
    const words = Uint32Array.from({ length: 4000 }, (_, i) => Math.imul(i, 2654435761) >>> 0);
    expect(unpackWords(packWords(words))).toEqual(words);
  });
  it('has its grids side by side in one texture, none over another', () => {
    const { size, at } = packed(FIELD_GRIDS);
    const owner = new Uint8Array(size[0] * size[1] * size[2]);
    FIELD_GRIDS.forEach((g, i) => {
      const [ox, oy, oz] = at[i] ?? [0, 0, 0];
      for (let z = 0; z < g.size[2]; z += 1) for (let y = 0; y < g.size[1]; y += 1) for (let x = 0; x < g.size[0]; x += 1) {
        const k = ox + x + size[0] * (oy + y + size[1] * (oz + z));
        owner[k] = (owner[k] ?? 0) + 1;
      }
    });
    expect(Math.max(...size)).toBeLessThanOrEqual(256);
    expect(owner.some((n) => n > 1)).toBe(false);
  });
  it('uses at least two thirds of the volume and keeps the words of each probe at its own address', async () => {
    const { grids, texels, laid } = await loadField();
    if (!laid) throw new Error('Missing light texture');
    // The old packing left roughly one slot in two empty. Allow half the useful volume again for gaps.
    expect(laid.length).toBeLessThanOrEqual(texels.length * 1.5);
    const { size: [width, height], at } = packed(grids);
    let from = 0;
    grids.forEach(({ size: [nx, ny, nz] }, i) => {
      const start = at[i];
      if (!start) throw new Error('Missing grid');
      const [ox, oy, oz] = start;
      for (let z = 0; z < nz; z += 1) for (let y = 0; y < ny; y += 1) for (let x = 0; x < nx; x += 1) {
        const to = ((z + oz) * height * width + (y + oy) * width + x + ox) * WORDS;
        for (let j = 0; j < WORDS; j += 1) {
          if (laid[to + j] !== texels[from + j]) throw new Error('Wrong light at ' + String([i, x, y, z, j]));
        }
        from += WORDS;
      }
    });
    expect(from).toBe(texels.length);
  });
  it('keeps the plaza and the open courts from lighting strips beside opaque gallery walls', async () => {
    const read = FieldReader.of(await loadField());
    const light = new Float32Array(3);
    const up = [0, 1, 0] as const;
    const check = (x: number, y: number, z: number, normal: readonly [number, number, number], dx = 0, dz = -1, high = 4): void => {
      const at = (depth: number): number => {
        read.irradiance(x + depth * dx, y, z + depth * dz, ...normal, light);
        return 0.2126 * (light[0] ?? 0) + 0.7152 * (light[1] ?? 0) + 0.0722 * (light[2] ?? 0);
      };
      // A hand's width beside the plaster should stay within two stops of the same surface half a metre into the room.
      // At 101 the grid stopped 67 cm short. The plaza made parts of this strip over forty times as bright.
      const strip = [0, 0.04, 0.08].map(at), inset = at(0.5);
      const where = String([x, y, z]);
      expect(inset, where).toBeGreaterThan(0);
      expect.soft(Math.max(...strip), where).toBeLessThan(high * inset);
      expect.soft(Math.min(...strip), where).toBeGreaterThan(inset / 4);
    };
    for (const y of [4.45, 5.1, 5.9, 6.3, 7.8, 9.4]) check(45.2, y, -3.242, [-1, 0, 0]);
    for (const x of [33, 35.4, 38.4, 42, 44.4]) {
      check(x, 4.11, -3.26, up);
      check(x, 4.4, -3.24, up);
    }
    // Floor, 4 cm off the wall. The upper passage of the Asian galleries and 526 used to read
    // 11 to 17 times too bright here. Check both sides of the turn around the Roman court as well.
    check(110.0367, 10.988, 8.61, up);
    check(146.61, 10.988, 8.5149, up, 1, 0);
    check(-48.66, 4.128, -136.6629, up, 1, 0);
    check(-114.1857, 13.618, -25.84, up);
    check(-114.2707, 13.618, -9.36, up, 0, 1);
    check(-132.43, 13.618, -18.9626, up, -1, 0);
    // The short bright bands under the plaster and around the doorway at 549 were 3½ to 5½ times as bright.
    // Give daylight a stop of falloff across half a metre. The shadow of the chair in 511 may still run deeper.
    check(131.82, 10.988, -19.5757, up, 1, 0, 2);
    check(-134.26, 4.128, 5.79, up, 0, -1, 2);
    check(-150.37, 4.128, -2.1532, up, 1, 0, 2);
    check(-49.8369, 13.618, -3.14, up, 0, -1, 2);
    check(14.54, 4.128, -136.6642, up, 1, 0, 2);
    check(-14.54, 4.128, -136.6621, up, -1, 0, 2);
    check(104.44, 14.128, -95.0187, up, -1, 0, 2);
    check(-62.29, 4.128, -115.1727, up, -1, 0, 2);
    // Above the sloping windows along Rockefeller, the first board in each upper room
    // took four to six times the light of its neighbours from across the new partition.
    for (const z of [-50.434, -51.106, -67.6427, -77.6429, -78.3174, -86.8377, -95.3042]) {
      check(-144.68, 12.3576, z, up, 1, 0, 2);
    }
    // The return in 828. A row clear of the skirting can still put a probe in a frame at eye level.
    for (const y of [13.93, 14.23, 14.53]) check(-144.69, y, -87.244, [0, 0, 1], 1, 0, 2);
  });
  it('is whole, holds no broken number, and keeps the order of the visit: street, vestibule, hall', async () => {
    const read = FieldReader.of(await loadField());
    const out = new Float32Array(3);
    const green = (x: number, y: number, z: number, n: readonly [number, number, number]): number => {
      read.irradiance(x, y, z, ...n, out);
      expect([...out].every((v) => Number.isFinite(v) && v >= 0), `light at ${String([x, y, z])}`).toBe(true);
      return out[1] ?? 0;
    };
    const landing = green(0, 4, 4, [0, 1, 0]);
    const vestibule = green(0, 4.2, -2.4, [0, 1, 0]);
    const hall = green(6, 4.2, -17.6, [0, 1, 0]);
    // The 224-ray trace through the closed doors gives 2.22 and 10.12 at these points. Median readings
    // over 60 cm squares give 2.20 and 10.19. Keep one to two stops at the threshold, three to four
    // from there to the hall. An over-dark vestibule would lose the second drop even if the order held.
    expect(landing).toBeGreaterThan(2 * vestibule);
    expect(landing).toBeLessThan(4 * vestibule);
    expect(vestibule).toBeGreaterThan(8 * hall);
    expect(vestibule).toBeLessThan(16 * hall);
    expect(hall).toBeGreaterThan(0.01);
    expect(FIELD_BAKE.rays).toBeGreaterThanOrEqual(128);
  });
});
