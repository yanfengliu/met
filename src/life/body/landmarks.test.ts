/** The previous child's lips were only about 30 mm across and the inside
 * corners of the eyes stood proud of the pupils. Check the visible surfaces,
 * including the narrowing of the pigment and each visitor's actual scale.
 */
import { expect, it } from 'vitest';
import { company } from '../cast/company.js';
import { FACES } from '../cast/faces.js';
import { figureOf } from '../wear/figures.js';
import { facePoint } from './face.js';
import type { Face } from './face.js';
import { EYE_HALF, EYE_X, lipHeight, tint } from './features.js';
import { FACE_COLS, headFrame } from './head.js';

const paint = { hair: 0, blood: 0, eye: 0, shine: 0, shade: 1 };

function corner(side: number, face: Face): number {
  // Find the last point with about half of the lip colour. Follow both
  // corners independently as the mouth curves up or down.
  let inner = 14, outer = 39;
  for (let i = 0; i < 10; i++) {
    const mid = (inner + outer) / 2;
    let vivid = 0;
    for (let j = -24; j <= 24; j++) {
      const d = tint(side * mid, lipHeight(face) + j / 8, 74, face, 0, paint);
      vivid = Math.max(vivid, d.blood);
    }
    if (vivid > 0.4) inner = mid;
    else outer = mid;
  }
  return inner;
}

it('keeps eye and mouth widths in proportion on the finished heads', () => {
  const widths = new Map<Face, number>();
  const { members } = company();
  // Approximate targets from the two tables in docs/research/portraits.md.
  // Allow three millimetres for the small cast, estimated landmarks and
  // the difference between a drawn lip edge and a measured corner.
  const samples = {
    man: { target: [54.5, 91.2, 33.3], count: 0, sum: [0, 0, 0] },
    woman: { target: [50.2, 87.8, 31.8], count: 0, sum: [0, 0, 0] },
    child: { target: [43.85, 80.35, 30.85], count: 0, sum: [0, 0, 0] },
  };
  for (const { guise } of members) {
    const { face, figure } = FACES[guise.face], { build } = guise;
    const sample = samples[guise.face === 'child' ? 'child' : figure];
    const k = headFrame(figureOf(figure).body).scale * build.size * build.head * (build.skull?.[0] ?? 1);
    const mouth = widths.get(face) ?? corner(1, face) + corner(-1, face);
    widths.set(face, mouth);
    const measured = [mouth, 2 * (EYE_X + EYE_HALF), 2 * (EYE_X - EYE_HALF)];
    if (guise.face === 'child') expect(mouth * k).toBeGreaterThan(39);
    sample.sum = sample.sum.map((x, i) => x + k * (measured[i] ?? NaN));
    sample.count++;
  }
  for (const [who, { sum, count, target }] of Object.entries(samples)) {
    expect(count).toBeGreaterThan(0);
    for (const [i, mm] of target.entries()) {
      expect(Math.abs((sum[i] ?? NaN) / count - mm), who).toBeLessThan(3);
    }
  }
});

it('returns into the socket on both sides of each pupil', () => {
  const p = new Float64Array(3);
  for (const [name, { face }] of Object.entries(FACES)) for (const side of [-1, 1]) {
    // Interpolate along the actual straight chords of the finest mesh.
    const depth = (at: number): number => {
      let x = 0, z = 0;
      for (let j = 0; j <= FACE_COLS / 4; j += 0.5) {
        facePoint(25, side * j / FACE_COLS, face, p, 'skin');
        const u = side * (p[0] ?? NaN), v = p[2] ?? NaN;
        if (u >= at) return z + (v - z) * (at - x) / (u - x);
        x = u;
        z = v;
      }
      throw new Error('Missing eye section');
    };
    const peak = depth(EYE_X);
    // At 10–12 mm from the centre the globe is still mostly covered by
    // the lid. Its rim and the bridge fill in some of the sphere's drop.
    expect(peak - depth(20), name).toBeGreaterThan(1.5);
    expect(peak - depth(20), name).toBeLessThan(5);
    expect(peak - depth(42), name).toBeGreaterThan(3.5);
    expect(peak - depth(42), name).toBeLessThan(8);
  }
});

it('puts the fullest part of the lower lid farther out than the highest point of the upper one', () => {
  for (const [name, { face }] of Object.entries(FACES)) {
    const peak = (sign: number): number => {
      let extent = 0, where = NaN;
      for (let i = -16; i <= 16; i++) {
        const x = EYE_X + i / 2;
        let from = 0, to = 9;
        for (let j = 0; j < 14; j++) {
          const y = (from + to) / 2;
          if (tint(x, sign * y, 70, face, 0, paint).eye > 0.5) from = y;
          else to = y;
        }
        if (from > extent) {
          extent = from;
          where = x;
        }
      }
      return where;
    };
    const upper = peak(1), lower = peak(-1);
    expect(upper, name).toBeLessThan(EYE_X);
    expect(lower, name).toBeGreaterThan(EYE_X);
    expect(lower - upper, name).toBeLessThan(5);
  }
});
