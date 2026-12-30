/** A smile lifted the mouth while the eyes stayed wide and the cheeks held a fixed highlight. */
import { expect, it } from 'vitest';
import { SHORT, facePoint } from '../body/face.js';
import { lipHeight, opening, step } from '../body/features.js';
import { FACE_COLS, headFrame } from '../body/head.js';
import { FACES } from '../cast/faces.js';
import { figureOf } from '../wear/figures.js';
import { rimFit } from '../wear/rims.js';
import { blank } from './doing.js';
import { expression, settleLids } from './expression.js';
import { CHEEK } from './lips.js';

it('narrows the eye with the cheek at the peak of a phrase', () => {
  const pose = blank(), live = new Float32Array(16);
  for (const id of [0, 8, 24, 25, 41, 42, 113]) {
    // Hold gaze and blink still while the clip moves. At rest even a faint
    // permanent smile should leave this visitor's old eye opening intact.
    const sample = (tick: number, talk: number, blink = 0): number => {
      pose.talk = talk;
      pose.clip = tick / 60;
      expression(live, 0, FACES.soft.face, 'woman', pose, id, 0);
      live[2] = blink;
      settleLids(live, 0, id);
      return live[2];
    };
    const quiet = sample(0, 0);
    expect(quiet).toBeCloseTo(0.105 + 0.103 * (id * 0.618 % 1) + 0.044 * (live[6] ?? NaN), 6);
    const frames = Array.from({ length: 240 }, (_, i) => sample(i, 0.85));
    const peak = Math.max(...frames), at = frames.indexOf(peak);
    // Six to nine percent more closure at the upper lid, in addition to
    // the lower lid rising with the cheek. A blink still reaches the rim.
    expect(peak - quiet).toBeGreaterThan(0.06);
    expect(peak - quiet).toBeLessThan(0.09);
    expect(sample(at, 0.85, 1)).toBe(1);
    expect(sample(at, 0.85)).toBe(peak);
    expect(sample(at, 0)).toBe(quiet);
  }
});

it('rolls both cheeks forward between the mouth and the lower lid on every head', () => {
  const p = new Float64Array(3), pose = blank(), live = new Float32Array(16);
  for (const [name, { face, figure }] of Object.entries(FACES)) {
    const { scale, eyes } = headFrame(figureOf(figure).body);
    const line = scale * lipHeight(face) * (1 - SHORT * face.young);
    const [, under] = opening(face);
    expect(line + CHEEK.y + CHEEK.radiusY, name).toBeLessThan(-under * scale - 1);
    expect(CHEEK.y - CHEEK.radiusY, name).toBeGreaterThan(11);
    // Children in the cast do not wear glasses. On adults the largest
    // lens ends two millimetres below its radius (wear/hats.ts).
    if (name !== 'child') {
      const rim = -(rimFit('dark', face).tall + 2) * scale;
      const dy = (rim - line - CHEEK.y) / CHEEK.radiusY;
      expect(CHEEK.depth * Math.max(0, 1 - dy * dy) ** 2, name).toBeLessThan(0.2);
    }
    pose.talk = 0;
    expression(live, 0, face, figure, pose, 0, 0);
    expect(step(CHEEK.rest, CHEEK.peak, live[6] ?? NaN)).toBe(0);
    // Sample a broad smile on the actual mesh. Decode the same mouth
    // height the moving head and its shadow both read.
    pose.talk = 0.85;
    let strength = 0;
    for (let i = 0; i < 240; i++) {
      pose.clip = i / 60;
      expression(live, 0, face, figure, pose, 0, 0);
      strength = Math.max(strength, step(CHEEK.rest, CHEEK.peak, live[6] ?? NaN));
    }
    const height = (Math.floor((live[7] ?? NaN) / 256) / 32768 - eyes[1]) * 1000;
    for (const side of [-1, 1]) {
      let high = 0;
      for (let row = 20; row <= 40; row++) for (let col = 1; col <= 10; col++) {
        facePoint(row, side * col / FACE_COLS, face, p, 'skin');
        const dx = (Math.abs(p[0] ?? NaN) * scale - CHEEK.x) / CHEEK.radiusX;
        const dy = ((p[1] ?? NaN) * scale - height - CHEEK.y) / CHEEK.radiusY;
        const depth = strength * CHEEK.depth * Math.max(0, 1 - dx * dx - dy * dy) ** 2;
        const front = step(0.041, 0.068, eyes[2] + (p[2] ?? NaN) * scale / 1000);
        high = Math.max(high, front * depth);
      }
      expect(high, name).toBeGreaterThan(1.2);
      expect(high, name).toBeLessThan(1.8);
    }
  }
});
