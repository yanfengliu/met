/**
 * The light bake on rooms small enough to know the answer: one thread of it (./worker.ts), the page's own reader (src/viewer/light/field.ts), no building.
 */
import { Worker } from 'node:worker_threads';

import { describe, expect, it } from 'vitest';

import { FIELD_OPEN } from '../../src/viewer/light/field-shape.js';
import { FieldReader, PROBE_FLOATS, probesOf } from '../../src/viewer/light/field.js';
import type { Grid } from '../../src/viewer/light/field.js';
import { GLOW_MOST, KIND, PANEL, channel } from './tracer.js';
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

/** Bakes the light of `walls`, and reads it as the page does. */
async function bake(walls: Walls, grid: Grid, bounces: number): Promise<{ reader: FieldReader; probes: Float32Array }> {
  const count = probesOf(grid);
  const shared = (length: number): Float32Array => new Float32Array(new SharedArrayBuffer(length * 4));
  const buffers = [shared(count * PROBE_FLOATS), shared(count * PROBE_FLOATS)] as const;
  const job: Job = {
    set: treeOf(Float32Array.from(walls.corners), Uint32Array.from(walls.words)), toSun: [0, 1, 0], lamps: [], rooms: { minX: 0, minZ: 0, width: 0, depth: 0, cell: 1, floors: [] },
    grids: [grid], open: FIELD_OPEN, rays: 192, extra: 0, seed: 1, lampGain: 1, ceilings: [0, 0, 0], fit: true, glassGain: 1,
    doubt: shared(count), buffers, worker: 0, workers: 1,
  };
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { workerData: job });
  try {
    for (let pass = -1; pass < bounces; pass += 1) {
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
});
