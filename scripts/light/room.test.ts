/**
 * The light bake on rooms small enough to know the answer: one thread of it (./worker.ts), the page's own reader (src/viewer/light/field.ts), no building.
 */
import { Worker } from 'node:worker_threads';

import { describe, expect, it } from 'vitest';

import { ClearSky, SUN_LIGHT } from '../../src/viewer/light/daylight.js';
import { FIELD_OPEN } from '../../src/viewer/light/field-shape.js';
import { FieldReader, PROBE_FLOATS, probesOf } from '../../src/viewer/light/field.js';
import type { Grid } from '../../src/viewer/light/field.js';
import { GLOW_MOST, KIND, PANEL, Tracer, channel } from './tracer.js';
import { treeOf } from './tree.js';
import type { Job } from './worker.js';

type Triple = readonly [number, number, number];
interface Walls { readonly corners: number[]; readonly words: number[] }

/** Paint that sends half its light back. */
const HALF = Math.round(Math.sqrt(0.5) * 255);
const PAINT = (HALF << 16) | (HALF << 8) | HALF;

/** A laylight's colour for a glow, as the bake keeps it. */
const glowing = (glow: number): number => Math.round(Math.sqrt(glow / GLOW_MOST) * 255) * 0x010101;
const glowOf = (glow: number): number => channel(glowing(glow), 0) * GLOW_MOST;

/** The six faces of a box, facing into it or out of it. */
function box(into: Walls, min: Triple, max: Triple, inward: boolean, kind: number, colour = PAINT): void {
  for (let axis = 0; axis < 3; axis += 1) {
    for (const side of [0, 1]) {
      const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
      const at = (a: number, b: number): number[] => {
        const p = [0, 0, 0];
        p[axis] = (side === 1 ? max : min)[axis] ?? 0;
        p[u] = (a === 1 ? max : min)[u] ?? 0;
        p[v] = (b === 1 ? max : min)[v] ?? 0;
        return p;
      };
      const quad = [at(0, 0), at(1, 0), at(1, 1), at(0, 1)] as const;
      const [a, b, c, d] = (side === 1) === inward ? [quad[0], quad[3], quad[2], quad[1]] : quad;
      into.corners.push(...a, ...b, ...c, ...a, ...c, ...d);
      into.words.push(((kind << 24) | colour) >>> 0, ((kind << 24) | colour) >>> 0);
    }
  }
}

/** A dark room with a window of glass in the wall where x is greatest: the opening's reach in y and in z. */
function windowed(max: Triple, low: readonly [number, number], high: readonly [number, number], kind: number): Walls {
  const walls: Walls = { corners: [], words: [] };
  const [x, y, z] = max;
  const quad = (a: Triple, b: Triple, c: Triple, d: Triple, word: number): void => {
    walls.corners.push(...a, ...b, ...c, ...a, ...c, ...d);
    walls.words.push(word >>> 0, word >>> 0);
  };
  const black = KIND.sheet << 24;
  const upright = (y0: number, y1: number, z0: number, z1: number, word: number): void => { quad([x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1], word); };
  box(walls, [0, 0, 0], max, true, KIND.sheet, 0);
  // The box's own face there makes way for four round the opening.
  walls.corners.splice(18, 18);
  walls.words.splice(2, 2);
  upright(0, y, 0, low[1], black);
  upright(0, y, high[1], z, black);
  upright(0, low[0], low[1], high[1], black);
  upright(high[0], y, low[1], high[1], black);
  upright(low[0], high[0], low[1], high[1], (kind << 24) | PAINT);
  return walls;
}

/** Bakes the light of `walls`, and reads it as the page does. */
async function bake(walls: Walls, grid: Grid, bounces: number, glassGain = 1, toSun: Triple = [0, 1, 0]): Promise<{ reader: FieldReader; probes: Float32Array }> {
  const count = probesOf(grid);
  const shared = (length: number): Float32Array => new Float32Array(new SharedArrayBuffer(length * 4));
  const buffers = [shared(count * PROBE_FLOATS), shared(count * PROBE_FLOATS)] as const;
  const job: Job = {
    set: treeOf(Float32Array.from(walls.corners), Uint32Array.from(walls.words)), toSun, lamps: [], rooms: { minX: 0, minZ: 0, width: 0, depth: 0, cell: 1, floors: [] },
    grids: [grid], open: FIELD_OPEN, rays: 192, extra: 0, seed: 1, lampGain: 1, ceilings: [0, 0, 0], fit: true, only: null, glassGain,
    doubt: shared(count), struck: new Uint8Array(new SharedArrayBuffer(count)), buffers, worker: 0, workers: 1,
  };
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { workerData: job });
  try {
    for (let pass = -2; pass < bounces; pass += 1) {
      await new Promise((done, fail) => {
        worker.once('message', (value) => { worker.off('error', fail); done(value); });
        worker.once('error', fail);
        worker.postMessage({ pass });
      });
    }
  } finally {
    await worker.terminate();
  }
  const probes = buffers[bounces & 1] ?? buffers[0];
  return { reader: new FieldReader([grid], probes, FIELD_OPEN), probes };
}

const green = (reader: FieldReader, at: Triple, n: Triple): number => {
  const out = new Float32Array(3);
  reader.irradiance(...at, ...n, out);
  return out[1] ?? 0;
};

describe('the light bake in a room whose answer is known', () => {
  // Two steps past the walls on every side, since a grid gives way to the open air over its last one.
  const grid: Grid = { origin: [-1.5, -1.5, -1.5], spacing: [1, 1, 1], size: [12, 8, 10], below: 0 };
  const probeOf = (x: number, y: number, z: number): number => (x + 2 + 12 * (y + 2 + 8 * (z + 2))) * PROBE_FLOATS;

  it('a closed room that glows evenly fills with glow / (1 - reflectance), the same everywhere and from every side; twice the glow is twice the light', async () => {
    const room = (glow: number): Walls => {
      const walls: Walls = { corners: [], words: [] };
      box(walls, [0, 0, 0], [8, 4, 6], true, KIND.diffuser, glowing(glow));
      return walls;
    };
    const [one, two] = await Promise.all([bake(room(1), grid, 11), bake(room(2), grid, 11)]);
    // Eleven bounces leave a three-hundredth of the light on its way; the stored bounces' bytes bring up to two hundredths.
    const settled = glowOf(1) / (1 - PANEL);
    for (let x = 0; x < 8; x += 1) for (let y = 0; y < 4; y += 1) for (let z = 0; z < 6; z += 1) {
      const i = probeOf(x, y, z);
      const mean = one.probes[i + 4] ?? 0;
      expect(Math.abs(mean / settled - 1), `${String(mean)} at probe ${String([x, y, z])}`).toBeLessThan(0.025);
      expect(Math.hypot(one.probes[i + 5] ?? 0, one.probes[i + 6] ?? 0, one.probes[i + 7] ?? 0)).toBeLessThan(0.02);
      // The day outside does not double: what is missing from twice the light is what comes in through the walls.
      expect(Math.abs((two.probes[i + 4] ?? 0) / mean / (glowOf(2) / glowOf(1)) - 1)).toBeLessThan(0.005);
    }
    for (const n of [[0, 1, 0], [1, 0, 0], [0, 0, -1]] as const) expect(green(one.reader, [3.3, 1.7, 2.9], n) / settled).toBeCloseTo(1, 1);
  });

  it('a wall between a glowing room and a dark one keeps the light on its side, though a whole row of probes has its grid points in the wall', async () => {
    const walls: Walls = { corners: [], words: [] };
    box(walls, [0, 0, 0], [3.3, 4, 6], true, KIND.diffuser, glowing(1));
    box(walls, [3.7, 0, 0], [8, 4, 6], true, KIND.sheet);
    box(walls, [3.3, -0.1, -0.1], [3.7, 4.1, 6.1], false, KIND.solid);
    const { reader, probes } = await bake(walls, grid, 8);
    const buried: number[] = [];
    for (let j = 0; j < 4; j += 1) for (let k = 0; k < 6; k += 1) {
      const at = probeOf(3, j, k);
      buried.push([12, 13, 14, 15, 16, 17].some((c) => (probes[at + c] ?? 0) > 0) ? 0 : 1);
    }
    expect(buried.reduce((a, b) => a + b, 0), 'every probe of the row stands aside, in a room').toBe(0);
    for (const y of [0.3, 1.4, 2.2, 3.6]) for (const z of [0.4, 1.9, 3.1, 5.5]) {
      const bright = green(reader, [3.3, y, z], [-1, 0, 0]);
      const dark = green(reader, [3.7, y, z], [1, 0, 0]);
      expect(bright, `the bright side at ${String([y, z])}`).toBeGreaterThan(1.2);
      expect(dark, `the dark side at ${String([y, z])}`).toBeLessThan(0.03 * bright);
    }
  });

  it('a small pane far overhead gives every probe the light of its measure, though a probe\'s even rays meet it once or not at all', async () => {
    const walls: Walls = { corners: [], words: [] };
    box(walls, [0, 0, 0], [8, 18, 6], true, KIND.sheet, 0);
    // A pane 0.8 by 0.6 a little under the ceiling, facing down.
    const [x0, x1, y, z0, z1] = [3.6, 4.4, 17.9, 2.7, 3.3];
    walls.corners.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z0, x1, y, z1, x0, y, z1);
    walls.words.push(((KIND.diffuser << 24) | glowing(4)) >>> 0, ((KIND.diffuser << 24) | glowing(4)) >>> 0);
    const tall: Grid = { origin: [-1.5, -1.5, -1.5], spacing: [1, 1, 1], size: [12, 22, 10], below: 0 };
    const { probes } = await bake(walls, tall, 0);
    for (let i = 0; i < 8; i += 1) for (let j = 0; j < 9; j += 1) for (let k = 0; k < 6; k += 1) {
      const [dx, dy, dz] = [i + 0.5 - 4, y - (j + 0.5), k + 0.5 - 3];
      const square = dx * dx + dy * dy + dz * dz;
      const due = (glowOf(4) * 0.48 * (dy / Math.sqrt(square))) / square / (4 * Math.PI);
      const mean = probes[(i + 2 + 12 * (j + 2 + 22 * (k + 2))) * PROBE_FLOATS + 4] ?? 0;
      expect(Math.abs(mean / due - 1), `${String(mean)} for ${String(due)} at probe ${String([i, j, k])}`).toBeLessThan(0.02);
    }
  });

  it('a small window at the end of a long dark room gives every probe the sky\'s light by its measure, though a probe\'s even rays meet it once or not at all', async () => {
    const [low, high] = [[1.6, 2.6], [2.4, 3.4]] as const;
    const long: Grid = { origin: [-1.5, -1.5, -1.5], spacing: [1, 1, 1], size: [22, 8, 10], below: 0 };
    const { probes } = await bake(windowed([18, 4, 6], low, high, KIND.glass), long, 0);
    const sky = new ClearSky([0, 1, 0]);
    let [all, count] = [0, 0];
    for (let i = 0; i < 15; i += 1) for (let j = 0; j < 4; j += 1) for (let k = 0; k < 6; k += 1) {
      let due = 0;
      for (let a = 0; a < 12; a += 1) for (let b = 0; b < 12; b += 1) {
        const to = [17.5 - i, low[0] + (0.8 * (a + 0.5)) / 12 - j - 0.5, low[1] + (0.8 * (b + 0.5)) / 12 - k - 0.5] as const;
        const far = Math.hypot(...to);
        const light = to[1] >= 0 ? sky.mean(to[0] / far, to[1] / far, to[2] / far)[1] : 0;
        due += (light * channel(PAINT, 0) * (0.64 / 144) * (to[0] / far)) / (far * far) / (4 * Math.PI);
      }
      // Below the horizon the window shows the ground, which is not reckoned here.
      if (j > 1) continue;
      const mean = probes[(i + 2 + 22 * (j + 2 + 8 * (k + 2))) * PROBE_FLOATS + 4] ?? 0;
      expect(Math.abs(mean / due - 1), `${String(mean)} for ${String(due)} at probe ${String([i, j, k])}`).toBeLessThan(0.3);
      all += mean / due;
      count += 1;
    }
    expect(all / count).toBeCloseTo(1, 1);
  });

  it('counts daylight several times over on its way in through a window, once through a show case\'s glass, and as much less on its way out', async () => {
    const [low, high] = [[0.5, 1], [3.5, 5]] as const;
    const at = (made: { probes: Float32Array }, x: number): number => made.probes[probeOf(x, 1, 2) + 4] ?? 0;
    const glass = windowed([8, 4, 6], low, high, KIND.glass);
    const clear = windowed([8, 4, 6], low, high, KIND.clear);
    const lit = windowed([8, 4, 6], low, high, KIND.glass);
    // A glowing panel on the far wall, which a probe before the house sees through the window.
    lit.corners.push(0.1, 0.5, 1, 0.1, 3.5, 1, 0.1, 3.5, 5, 0.1, 0.5, 1, 0.1, 3.5, 5, 0.1, 0.5, 5);
    lit.words.push(((KIND.diffuser << 24) | glowing(6)) >>> 0, ((KIND.diffuser << 24) | glowing(6)) >>> 0);
    const [plain, more, once, same, out, less] = await Promise.all([bake(glass, grid, 0), bake(glass, grid, 0, 4), bake(clear, grid, 0), bake(clear, grid, 0, 4), bake(lit, grid, 0), bake(lit, grid, 0, 4)]);
    expect(at(more, 5) / at(plain, 5)).toBeCloseTo(4, 1);
    expect(at(same, 5) / at(once, 5)).toBeCloseTo(1, 3);
    const seen = at(out, 9) - at(plain, 9);
    expect(seen).toBeGreaterThan(0.02);
    expect(seen / (at(less, 9) - at(more, 9))).toBeCloseTo(4, 1);
  });

  it('raises what the sun\'s patch behind a window sends on with the rest of the daylight, but not a patch under a roof of glass', async () => {
    const at = (made: { probes: Float32Array }): number => made.probes[probeOf(3, 2, 2) + 4] ?? 0;
    const roofed: Walls = { corners: [], words: [] };
    box(roofed, [0, 0, 0], [8, 4, 6], true, KIND.sheet, 0);
    roofed.words[6] = roofed.words[7] = ((KIND.glass << 24) | PAINT) >>> 0;
    for (const [room, toSun, gain] of [[windowed([8, 4, 6], [0.5, 1], [3.5, 5], KIND.glass), [Math.SQRT1_2, Math.SQRT1_2, 0], 4], [roofed, [0, 1, 0], 1]] as const) {
      const floor: Walls = { corners: [...room.corners, 1, 0.05, 1, 1, 0.05, 5, 7, 0.05, 5, 1, 0.05, 1, 7, 0.05, 5, 7, 0.05, 1], words: [...room.words, (KIND.sheet << 24) | PAINT, (KIND.sheet << 24) | PAINT] };
      const [bare, more, pale, raised] = await Promise.all([bake(room, grid, 0, 1, toSun), bake(room, grid, 0, 4, toSun), bake(floor, grid, 0, 1, toSun), bake(floor, grid, 0, 4, toSun)]);
      expect(at(pale) - at(bare)).toBeGreaterThan(0.01);
      expect((at(raised) - at(more)) / (at(pale) - at(bare))).toBeCloseTo(gain, 2);
    }
  });

  it('lights a room by the sun\'s patch on its floor, small as it is, to every probe what a sum over the patch gives', async () => {
    const toSun = [Math.SQRT1_2, Math.SQRT1_2, 0] as const;
    const room = windowed([8, 4, 6], [1.6, 2.5], [2.6, 3.5], KIND.glass);
    // The window stands in the wall where x is 8, so the beam at 45 degrees lands on the pale floor, 5 cm up, from x 5.45 to 6.45.
    const pale: Walls = { corners: [...room.corners, 1, 0.05, 1, 1, 0.05, 5, 7, 0.05, 5, 1, 0.05, 1, 7, 0.05, 5, 7, 0.05, 1], words: [...room.words, (KIND.sheet << 24) | PAINT, (KIND.sheet << 24) | PAINT] };
    const night = windowed([8, 4, 6], [1.6, 2.5], [2.6, 3.5], KIND.glass);
    const [lit, bare] = await Promise.all([bake(pale, grid, 0, 1, toSun), bake(night, grid, 0, 1, toSun)]);
    const sent = (SUN_LIGHT[1] * Math.SQRT1_2 * channel(PAINT, 0) ** 2) / Math.PI;
    for (const [x, y, z] of [[2, 1, 1], [3, 2, 2], [4, 3, 3], [6, 2, 4], [5, 1, 3], [1, 3, 5]] as const) {
      let sum = 0;
      for (let i = 0; i < 40; i += 1) for (let j = 0; j < 40; j += 1) {
        // A probe stands in the middle of its metre.
        const [dx, dy, dz] = [4.95 + (i + 0.5) / 40 - x, -0.45 - y, 2 + (j + 0.5) / 40 - z];
        const square = dx * dx + dy * dy + dz * dz;
        sum += (sent * -dy) / Math.sqrt(square) / square / 1600 / (4 * Math.PI);
      }
      // The floor also sends on the little sky that it sees; the net across the beam is a tenth of a metre wide.
      const at = probeOf(x, y, z) + 4;
      expect(((lit.probes[at] ?? 0) - (bare.probes[at] ?? 0)) / sum, `at ${String([x, y, z])}`).toBeGreaterThan(0.93);
      expect(((lit.probes[at] ?? 0) - (bare.probes[at] ?? 0)) / sum, `at ${String([x, y, z])}`).toBeLessThan(1.07);
    }
  });

  it('a house across the avenue hides the sky behind it and throws no shadow, as on the page', () => {
    const walls: Walls = { corners: [], words: [] };
    box(walls, [10, 0, -5], [14, 30, 5], false, KIND.far);
    const tracer = new Tracer(treeOf(Float32Array.from(walls.corners), Uint32Array.from(walls.words)));
    expect(tracer.first(0, 2, 0, 1, 0, 0, 100)).toBeGreaterThanOrEqual(0);
    expect(tracer.t).toBeCloseTo(10, 4);
    expect(tracer.clear(0, 2, 0, 1, 0, 0, 100)).toBe(true);
  });
});
