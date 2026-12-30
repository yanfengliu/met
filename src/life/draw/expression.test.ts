import { expect, it } from 'vitest';
import { FACES } from '../cast/faces.js';
import { blank } from './doing.js';
import { expression, settleLids } from './expression.js';

it('opens and closes the lips during a phrase, sampling only the speaker’s clip time', () => {
  const d = blank(), out = new Float32Array(16);
  function sample(ticks: number, talk = 0.85, blinkAt = ticks / 60): number {
    d.talk = talk;
    d.clip = ticks / 60;
    out[3] = 0.8;
    out[4] = 0.9;
    expression(out, 0, FACES.soft.face, 'woman', d, 24, blinkAt);
    expect(out[3]).toBeCloseTo(0.8);
    expect(out[4]).toBeCloseTo(0.9);
    return out[5] ?? -1;
  }
  const frames = Array.from({ length: 240 }, (_, t) => sample(t));
  expect(Math.max(...frames)).toBeGreaterThan(0.65);
  expect(Math.max(...frames)).toBeLessThanOrEqual(1);
  expect(frames.filter((v) => v === 0).length).toBeGreaterThan(20);
  expect(frames.map((v, t) => Math.abs(v - (frames[t - 1] ?? v))).every(v => v < 0.35)).toBe(true);
  for (let i = 239; i >= 0; i -= 2) expect(sample(i, 0.85, 29 - i / 69)).toBe(frames[i]);
  for (let i = 0; i < 240; i += 15) expect(sample(i, 0)).toBe(0);
});

it('lifts the cheeks on individual phrases, more slowly than the jaw', () => {
  const d = blank(), out = new Float32Array(16);
  d.talk = 0.85;
  const smile = (i: number, tick: number): number => {
    d.clip = tick / 60;
    expression(out, 0, FACES.soft.face, 'woman', d, i, 3);
    return out[6] ?? 0;
  };
  const a = Array.from({ length: 300 }, (_, k) => smile(25, k));
  expect(Math.max(...a)).toBeGreaterThan(0.7);
  expect(Math.min(...a)).toBeLessThan(0.32);
  // If a group shares a starting time the rise and fall of each smile should still differ.
  const b = a.map((v, k) => v - smile(26, k));
  expect(Math.max(...b) - Math.min(...b)).toBeGreaterThan(0.25);
  for (let k = 1; k < a.length; k++) expect(Math.abs(smile(25, k) - smile(25, k - 1))).toBeLessThan(0.03);
});

it('lets the upper lid follow a glance both ways, keeping a full blink', () => {
  const out = new Float32Array(16);
  const down = (id: number, y: number, blink = 0): number => {
    out[1] = y;
    out[2] = blink;
    settleLids(out, 0, id);
    return out[2];
  };
  for (const id of [0, 8, 24, 41, 42, 113]) {
    // The lid travels a little under 10 mm. It still covers the top of a
    // neutral iris and leaves the pupil visible on a three mm glance up.
    const level = down(id, 0), raised = down(id, 3), reading = down(id, -5.4);
    expect(level).toBeGreaterThan(0.09);
    expect(level).toBeLessThan(0.22);
    expect(raised).toBeGreaterThanOrEqual(0);
    expect(raised).toBeLessThan(level - 0.07);
    expect(reading).toBeGreaterThan(level + 0.29);
    expect(reading).toBeLessThan(0.6);
    for (const y of [3, 0, -5.4]) {
      const half = down(id, y, 0.5);
      expect(half).toBeGreaterThan(down(id, y));
      expect(half).toBeLessThan(1);
      expect(down(id, y, 1)).toBe(1);
    }
  }
});

it('closes quicker than it opens, varies the interval and sometimes stops partway', () => {
  const d = blank(), out = new Float32Array(16);
  const times: number[] = [];
  let full = 0, partial = 0, count = 0;
  for (const id of [1, 14, 31, 38, 42, 104]) {
    const rate = 120;
    const lid = (i: number): number => {
      expression(out, 0, FACES.fine.face, 'woman', d, id, i / rate);
      return out[2] ?? NaN;
    };
    const path = Array.from({ length: rate * 60 }, (_, i) => lid(i));
    // Draw backwards in steps of four to replay a 30 Hz view.
    for (let i = path.length - 4; i >= 0; i -= 4) {
      if (lid(i) !== path[i]) throw Error('Replay moved a blink');
    }
    let start = -1, peak = 0, end = 0, depth = 0, last = -1;
    for (const [i, v] of path.entries()) {
      if (!(v >= 0 && v <= 1)) throw Error('Lid outside its travel');
      if (v > 0) {
        if (start < 0) start = i;
        if (v > depth) peak = i;
        if (v >= depth) end = i;
        depth = Math.max(depth, v);
      } else if (start >= 0) {
        if (start > 0) {
          // A full blink lasts closed for two frames or more at 120 Hz.
          // The upstroke takes at least 50 ms longer than the downstroke.
          if (depth === 1) {
            expect(end - peak).toBeGreaterThanOrEqual(1);
            full++;
          }
          if (depth < 0.9) partial++;
          expect(i - end - (peak - start)).toBeGreaterThan(0.05 * rate);
          if (last >= 0) times.push((start - last) / rate);
          count++;
        }
        last = start;
        start = -1;
        depth = 0;
      }
    }
  }
  expect(full).toBeGreaterThan(count / 4);
  expect(partial).toBeGreaterThan(count / 4);
  expect(count / 6).toBeGreaterThan(10);
  expect(count / 6).toBeLessThan(24);
  expect(Math.min(...times)).toBeGreaterThan(0.32);
  expect(Math.max(...times) - Math.min(...times)).toBeGreaterThan(2);
});

it('raises the brows for emphasis, relaxing them more slowly than the lips', () => {
  const d = blank(), out = new Float32Array(16);
  d.talk = 1;
  const sample = (k: number, id: number): number => {
    d.clip = k / 120;
    expression(out, 0, FACES.even.face, 'man', d, id, d.clip);
    const a = out[12] ?? NaN, b = out[13] ?? NaN;
    if (Math.min(a, b) < 0 || Math.max(a, b) >= 4) throw Error('Brow out of range');
    return (a + b) / 2;
  };
  for (const id of [14, 23, 31, 38, 105]) {
    const samples = Array.from({ length: 1200 }, (_, k) => sample(k, id));
    const peak = Math.max(...samples), at = samples.indexOf(peak);
    expect(peak).toBeGreaterThan(1);
    const earlier = samples.slice(0, at).lastIndexOf(0), later = samples.indexOf(0, at);
    if (earlier >= 0 && later >= 0) {
      expect(at - earlier).toBeGreaterThan(22);
      expect(later - at).toBeGreaterThan(1.5 * (at - earlier));
    }
    for (let k = 1196; k >= 0; k -= 4) {
      if (sample(k, id) !== samples[k]) throw Error('Brow moved on replay');
    }
    d.talk = 0;
    expect(sample(at, id)).toBe(0);
    d.talk = 1;
  }
});
