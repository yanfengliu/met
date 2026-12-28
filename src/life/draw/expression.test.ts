import { expect, it } from 'vitest';
import { FACES } from '../cast/faces.js';
import { blank } from './doing.js';
import { expression } from './expression.js';

it('opens and closes the lips during a phrase, sampling only the speaker’s clip time', () => {
  const d = blank(), out = new Float32Array(8);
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
  const d = blank(), out = new Float32Array(8);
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
