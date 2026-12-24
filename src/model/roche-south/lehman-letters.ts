/**
 * Plain capitals for the sign over the Lehman court and for the exit signs in the old west front, as distances their finishes measure (lehman-painted.ts,
 * lehman-front-surface.ts): each letter one tall, its feet at the origin, told by its strokes. Only the letters those words need.
 */

/** What the letters are made of: a straight stroke from a to b, a half round from the stem between two heights out to `reach`, and an oval, open at the right for a C. */
export const letterFunctions = /* glsl */ `
  float fitLimb(vec2 q, vec2 a, vec2 b) {
    vec2 e = b - a, v = q - a;
    return length(v - e * clamp(dot(v, e) / dot(e, e), 0., 1.));
  }
  float fitBowl(vec2 q, float low, float top, float reach) {
    float r = .5 * (top - low);
    vec2 v = vec2(max(q.x - reach + r, 0.), q.y - low - r);
    return q.x < 0. ? length(vec2(q.x, abs(v.y) - r)) : abs(length(v) - r);
  }
  float fitOval(vec2 q, bool gap) {
    const vec2 r = vec2(.4, .5);
    vec2 v = (q - r) / r;
    v.y = abs(v.y);
    return gap && v.x > .72 && v.y < .694 ? length((v - vec2(.72, .694)) * r) : abs(length(v) - 1.) * .45;
  }
`;

const limb = (ax: number, ay: number, bx: number, by: number): string => `fitLimb(q, vec2(${[ax, ay].map((v) => v.toFixed(2)).join(', ')}), vec2(${[bx, by].map((v) => v.toFixed(2)).join(', ')}))`;
const least = (first: string, ...rest: string[]): string => rest.reduce((a, b) => `min(${a}, ${b})`, first);
const STEM = limb(0, 0, 0, 1);

/** Each letter's width in its own heights, and the distance from q to its strokes. */
const LETTERS: Readonly<Record<string, readonly [width: number, distance: string]>> = {
  A: [0.74, least(limb(0, 0, 0.37, 1), limb(0.37, 1, 0.74, 0), limb(0.13, 0.33, 0.61, 0.33))],
  B: [0.54, least(STEM, 'fitBowl(q, .53, 1., .48)', 'fitBowl(q, 0., .53, .54)')],
  C: [0.76, 'fitOval(q, true)'],
  E: [0.5, least(STEM, limb(0, 0, 0.5, 0), limb(0, 0.52, 0.43, 0.52), limb(0, 1, 0.5, 1))],
  H: [0.66, least(STEM, limb(0.66, 0, 0.66, 1), limb(0, 0.52, 0.66, 0.52))],
  I: [0, STEM],
  L: [0.47, least(STEM, limb(0, 0, 0.47, 0))],
  M: [0.82, least(STEM, limb(0, 1, 0.41, 0.12), limb(0.41, 0.12, 0.82, 1), limb(0.82, 0, 0.82, 1))],
  N: [0.68, least(STEM, limb(0, 1, 0.68, 0), limb(0.68, 0, 0.68, 1))],
  O: [0.8, 'fitOval(q, false)'],
  R: [0.56, least(STEM, 'fitBowl(q, .47, 1., .52)', limb(0.27, 0.47, 0.58, 0))],
  T: [0.62, least(limb(0, 1, 0.62, 1), limb(0.31, 0, 0.31, 1))],
  X: [0.6, least(limb(0, 0, 0.6, 1), limb(0, 1, 0.6, 0))],
};

/** Statements that lower `d` to the distance, in letter heights, from `at` to the strokes of `words`: one line, centred on x = 0, `apart` between its letters. */
export function lettered(words: string, apart: number): string {
  const wide = words.split('').map((c) => LETTERS[c]?.[0] ?? 0.3);
  let x = -(wide.reduce((s, w) => s + w, 0) + apart * (words.length - 1)) / 2;
  return words.split('').map((c, i) => {
    const [from, w, letter] = [x, wide[i] ?? 0, LETTERS[c]];
    x += w + apart;
    return letter ? `if (abs(at.x - ${(from + w / 2).toFixed(3)}) < ${(w / 2 + 0.12).toFixed(3)}) { vec2 q = vec2(at.x - ${from.toFixed(3)}, at.y); d = min(d, ${letter[1]}); }` : '';
  }).filter((s) => s !== '').join('\n        ');
}
