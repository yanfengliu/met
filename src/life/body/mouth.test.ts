/** In the hall, people at rest all had the same lifted corners. In profile a narrow spike of skin cut through each lower lip near the cheek. */
import { expect, it } from 'vitest';

import { FACES } from '../cast/faces.js';
import { blank } from '../draw/doing.js';
import { expression } from '../draw/expression.js';
import { figureOf } from '../wear/figures.js';
import { SHORT } from './face.js';
import { lipHeight, relief, step, tint } from './features.js';
import { headFrame } from './head.js';

it('rounds both lip rolls into the cheek without a point just short of the corner', () => {
  for (const [name, { face }] of Object.entries(FACES)) {
    const half = 26 * face.mouthWide;
    let bend = 0;
    // In a 1 mm strip across the crease the profile may turn up to 20 degrees. Sample either side of the closed mouth.
    for (const side of [-1, 1]) for (let x = 0.77 * half; x < 1.06 * half; x += 0.35) {
      for (let d = -4; d <= 4; d += 0.4) {
        const y = lipHeight(face) + d;
        const a = relief(side * (x - 0.5), y, face), b = relief(side * x, y, face), c = relief(side * (x + 0.5), y, face);
        bend = Math.max(bend, Math.abs(Math.atan(2 * (b - a)) - Math.atan(2 * (c - b))));
      }
    }
    expect((bend * 180) / Math.PI, name).toBeLessThan(20);
  }
});

it('lets the cheeks lead the resting corners without pulling the colour off the widest vowel', () => {
  const paint = { hair: 0, blood: 0, eye: 0, shine: 0, shade: 1 };
  const heights: number[] = [];
  for (const [name, { face, figure }] of Object.entries(FACES)) {
    const height = lipHeight(face);
    // Trace the darkest line through the colour sheet to find where the rolls meet.
    const seam = (x: number): number => {
      let shade = 1, at = NaN;
      for (let k = -80; k <= 100; k++) {
        const d = k / 20, sample = tint(x, height + d, 74, face, 0, paint).shade;
        if (sample < shade) {
          shade = sample;
          at = d;
        }
      }
      return at;
    };
    const corner = 0.88 * 26 * face.mouthWide, left = seam(corner), right = seam(-corner);
    expect(Math.sign(left - right), name).toBe(Math.sign(face.balance));
    expect(Math.abs(left - right), name).toBeLessThan(1.8);
    heights.push((left + right) / 2);
    // A syllable can reach 0.54 + 0.48 + 0.12 in ../draw/expression.ts. Check both edges at the incisors in ../draw/surface-shader.ts.
    const open = 0.48 + 2.04 * 1.14;
    const scale = figure === 'woman' ? 0.945 : 1, vertical = scale * (1 - SHORT * face.young);
    for (const x of [-12, -8, 0, 8, 12]) {
      const u = Math.abs(x);
      const y = (face.smile - 1) * 3 * (x / 26) ** 2 - 0.65 * Math.exp(-(((u - 4) / 5) ** 2)) + 0.32 * Math.exp(-(((u - 14) / 6) ** 2));
      expect(Math.abs(seam(x / scale) * vertical - y), name).toBeLessThan(0.4);
      for (const d of [-open, open]) expect(tint(x / scale, height + (y + d) / vertical, 74, face, 0, paint).blood, name).toBeGreaterThan(0.5);
    }
  }
  expect(Math.min(...heights)).toBeLessThan(0);
  expect(Math.max(...heights)).toBeGreaterThan(1);
});

it('keeps a speaking mouth inside the colour of both lips even on a narrow face', () => {
  const paint = { hair: 0, blood: 0, eye: 0, shine: 0, shade: 1 };
  for (const [name, { face, figure }] of Object.entries(FACES)) {
    const { eyes, scale } = headFrame(figureOf(figure).body);
    const vertical = scale * (1 - SHORT * face.young), height = lipHeight(face);
    const pose = blank(), live = new Float32Array(16);
    expression(live, 0, face, figure, pose, 0, 0);
    // Decode the Float32 read in both shaders. A change in jaw opening cannot move the ends of the slit.
    const code = live[7] ?? NaN, width = (code % 256) / 200, line = Math.floor(code / 256) / 32768;
    const error = (line - eyes[1]) * 1000 - vertical * height;
    expect(Math.abs(error), name).toBeLessThan(0.016);
    expect(Math.abs(width - face.mouthWide * scale) * 26, name).toBeLessThan(0.066);
    pose.talk = 0.85;
    let peak = 0;
    for (let i = 0; i < 180; i++) {
      pose.clip = i / 60;
      expression(live, 0, face, figure, pose, 0, pose.clip);
      peak = Math.max(peak, live[5] ?? NaN);
      if (live[7] !== code) throw Error('The mouth moved in the build pose');
    }
    expect(peak).toBeGreaterThan(0.65);
    // The old fixed-width slit ran past the child's lower roll at x = 18 mm. Check both sides through the taper.
    let least = 1;
    for (let i = 0; i <= 100; i++) {
      const x = (i / 100) * 26 * face.mouthWide * scale;
      const span = 1 - step(13, 24, x / width);
      if (i >= 94) expect(span, name).toBe(0);
      if (span < 0.1) continue;
      const y = (face.smile - 1) * 3 * (x / 26) ** 2 - 0.65 * Math.exp(-(((x - 4) / 5) ** 2)) + 0.32 * Math.exp(-(((x - 14) / 6) ** 2));
      const gap = 0.48 + 2.04 * peak * span;
      for (const side of [-1, 1]) for (const edge of [-gap, gap]) {
        const sample = tint((side * x) / scale, height + (error + y + edge) / vertical, 74, face, 0, paint);
        least = Math.min(least, sample.blood);
      }
    }
    expect(least, name).toBeGreaterThan(0.5);
  }
});
