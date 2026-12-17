/**
 * A registry of detailed forms for tests (imported only by `*.test.ts` and other testing helpers): no object of the model has a detailed form yet, so the
 * engine's tests build real ones of their own. `vessel` is a turned vessel, a pure function of its record like any form: `w` across and `h` tall,
 * its profile's swell and its colour's mottle seeded by `seed`, `segments` round (24 when not given) and 16 rings up, open at the top and closed by
 * a fan at its foot. It has `vesselTriangles(segments)` triangles.
 */
import type { FormBuilder, FormRegistry, FormShape } from './forms.js';
import type { FormRecord } from './types.js';

const RINGS = 16;

/** The number `record` holds at `key`, or `fallback`; a test that gives a record of another shape fails here, naming the key. */
function numberAt(record: FormRecord, key: string, fallback?: number): number {
  const value = record[key] ?? fallback;
  if (typeof value !== 'number') throw new Error(`The test form "${record.kind}" needs a number at "${key}".`);
  return value;
}

/** The triangles of a vessel `segments` round. */
export const vesselTriangles = (segments = 24): number => segments * (RINGS - 1) * 2 + segments;

/** mulberry32, seeded: the same seed gives the same numbers on every thread. */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let x = state;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** The turned vessel of the header. */
export function vessel(record: FormRecord): FormShape {
  const w = numberAt(record, 'w');
  const h = numberAt(record, 'h');
  const segments = numberAt(record, 'segments', 24);
  const rand = seeded(numberAt(record, 'seed'));
  const swell = 0.25 + rand() * 0.5;
  const neck = 0.35 + rand() * 0.3;
  const radius = (t: number): number => (w / 2) * Math.max(0.2, Math.min(1, neck + (1 - neck) * Math.sin(Math.PI * Math.min(1, t / (0.4 + swell * 0.5)))));
  const side = RINGS * segments;
  const count = side + segments + 1;
  const position = new Float32Array(count * 3);
  for (let r = 0; r < RINGS; r += 1) {
    const t = r / (RINGS - 1);
    for (let s = 0; s < segments; s += 1) {
      const a = (2 * Math.PI * s) / segments;
      position.set([Math.cos(a) * radius(t), t * h, Math.sin(a) * radius(t)], (r * segments + s) * 3);
    }
  }
  // The foot: its ring again, apart, with a centre, so its normals look down.
  for (let s = 0; s < segments; s += 1) position.set(position.subarray(s * 3, s * 3 + 3), (side + s) * 3);
  const centre = side + segments;
  const index = new Uint16Array(vesselTriangles(segments) * 3);
  let k = 0;
  for (let r = 0; r + 1 < RINGS; r += 1) {
    for (let s = 0; s < segments; s += 1) {
      const a = r * segments + s;
      const b = r * segments + ((s + 1) % segments);
      index.set([a, a + segments, b, b, a + segments, b + segments], k);
      k += 6;
    }
  }
  for (let s = 0; s < segments; s += 1) {
    index.set([centre, side + s, side + ((s + 1) % segments)], k);
    k += 3;
  }
  // Each side vertex's normal is the sum of its faces' normals, made unit; the foot's look down.
  const sum = new Float64Array(side * 3);
  for (let i = 0; i < (RINGS - 1) * segments * 6; i += 3) {
    const [a, b, c] = [(index[i] ?? 0) * 3, (index[i + 1] ?? 0) * 3, (index[i + 2] ?? 0) * 3];
    const u = [0, 1, 2].map((j) => (position[b + j] ?? 0) - (position[a + j] ?? 0));
    const v = [0, 1, 2].map((j) => (position[c + j] ?? 0) - (position[a + j] ?? 0));
    const n = [(u[1] ?? 0) * (v[2] ?? 0) - (u[2] ?? 0) * (v[1] ?? 0), (u[2] ?? 0) * (v[0] ?? 0) - (u[0] ?? 0) * (v[2] ?? 0), (u[0] ?? 0) * (v[1] ?? 0) - (u[1] ?? 0) * (v[0] ?? 0)];
    for (const at of [a, b, c]) for (let j = 0; j < 3; j += 1) sum[at + j] = (sum[at + j] ?? 0) + (n[j] ?? 0);
  }
  const normal = new Float32Array(count * 3);
  for (let v = 0; v < side; v += 1) {
    const l = Math.hypot(sum[v * 3] ?? 0, sum[v * 3 + 1] ?? 0, sum[v * 3 + 2] ?? 0) || 1;
    normal.set([(sum[v * 3] ?? 0) / l, (sum[v * 3 + 1] ?? 0) / l, (sum[v * 3 + 2] ?? 0) / l], v * 3);
  }
  for (let v = side; v < count; v += 1) normal.set([0, -1, 0], v * 3);
  const hue = [0.55 + rand() * 0.4, 0.35 + rand() * 0.3, 0.2 + rand() * 0.2];
  const colour = new Uint8Array(count * 3);
  const finish = new Uint8Array(count * 2);
  for (let v = 0; v < count; v += 1) {
    const mottle = 0.8 + rand() * 0.2;
    for (let j = 0; j < 3; j += 1) colour[v * 3 + j] = Math.round(Math.sqrt((hue[j] ?? 0) * mottle) * 255);
    finish.set([Math.round((0.45 + rand() * 0.2) * 255), 0], v * 2);
  }
  return { position, normal, colour, finish, index };
}

/** The rings of a banded vessel's etched band: from the seventh to the tenth, round its belly. */
export const BAND_RINGS = [6, 9] as const;

/**
 * A patterned kind: the vessel with an etched band round its belly, its along running twelve band widths round and its across up the band, plain
 * steel above and below it and on the foot.
 */
export const bandedVessel: FormBuilder = Object.assign(
  (record: FormRecord): FormShape => {
    const shape = vessel(record);
    const segments = numberAt(record, 'segments', 24);
    const pattern = new Float32Array((shape.position.length / 3) * 4);
    const [low, high] = BAND_RINGS;
    for (let r = 0; r < RINGS; r += 1) {
      const band = r >= low && r <= high;
      for (let s = 0; s < segments; s += 1) pattern.set([(s / segments) * 12, band ? (r - low) / (high - low) : 0, band ? 1 : 0, 0], (r * segments + s) * 4);
    }
    return { ...shape, pattern };
  },
  { patterned: true as const },
);

/** The tests' registry: the vessel and the banded vessel. */
export const TEST_FORMS: FormRegistry = Object.freeze({ vessel, 'banded-vessel': bandedVessel });

/** A vessel's record. */
export const vesselRecord = (seed: number, w = 0.4, h = 0.6, segments?: number): FormRecord => ({ kind: 'vessel', seed, w, h, ...(segments === undefined ? {} : { segments }) });
