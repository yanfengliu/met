/**
 * The gauntlet's hand (./arm.ts), in the hand's frame: its cuff's lames over the back of the hand, the knuckle plate, and the fingers and thumb,
 * scaled over leather as 22973's are, or one plate a joint; a mitten's plates over the fingers together.
 */
import { Matrix4, Vector3 } from './vec.js';
import { bump, span } from './curve.js';
import { rivets } from './fittings.js';
import { hanging, lames, plate, ringPoint } from './loft.js';
import { ETCHED } from './sculpt.js';
import type { Sculpt } from './sculpt.js';
import type { ArmStyle } from './arm.js';

const FULL = (n: number): number[] => span(0, 2 * Math.PI, n).slice(0, -1);
const HALF = Math.PI / 2;

/**
 * One finger or thumb: `lengths` of its joints, hanging from `base`, each bent by its share of `curl` toward the palm (−X). Scaled, it is a
 * leather glove finger with two small steel scales to a joint over its back, each lapping the next toward the tip, as the Field and Tilt
 * armour's gauntlets are made; otherwise one plate a joint, leather underneath.
 */
function finger(sc: Sculpt, base: Matrix4, lengths: readonly number[], r: number, curl: number, scaled = false, fist = false, knuckles?: readonly number[], over = 0): void {
  const m = base.clone();
  // In a fist the first two joints take the most, so that the finger's back shows below the knuckles and its end turns in under the palm.
  const bends = knuckles ?? (fist ? [1.6, 1.75, 1.1] : [1.25, 1.5, 1.05]);
  lengths.forEach((length, j) => {
    m.multiply(new Matrix4().makeRotationZ(-curl * (bends[j] ?? 1)));
    const from = sc.vertexCount;
    const r0 = r * (1 - 0.1 * j);
    const loft = hanging([
      [0, r0 * 1.08, r0 * 1.08, r0 * 1.08],
      [length, r0 * 0.9, r0 * 0.9, r0 * 0.9],
    ]);
    const last = j === lengths.length - 1;
    if (scaled && !sc.far) {
      // A finger is too small for the plates' fine grid: eight sides to the glove, four cells across a scale, smooth-shaded.
      sc.as('leather', () => {
        plate(sc, { loft, ts: last ? [0, length, length + r0 * 0.7] : [0, length], as: FULL(8), wrap: true, off: (t) => (t > length ? -r0 * 0.55 : -0.0006), smooth: false });
      });
      // Each scale run ends at its joint, or reaches `over` of the finger's radius on over it, so that the back of a bent joint stays covered.
      lames(sc, { loft, as: span(HALF - 1.55, HALF + 1.55, 4), from: -0.003, to: length + (last ? r0 * 0.35 : 0.001 + over * r0), count: 2, base: 0.0008, step: 0.0011, lap: 0.2, edges: '', smooth: false });
    } else {
      plate(sc, { loft, ts: last ? [0, length, length + r0 * 0.7] : [0, length], as: FULL(6), wrap: true, off: (t) => (t > length ? -r0 * 0.55 : 0), role: (_t, a) => (Math.cos(a - HALF) < -0.4 ? 'leather' : undefined) });
    }
    if (last) {
      sc.cap(
        new Vector3(0, -length - r0 * 0.95, 0),
        FULL(6)
          .map((a) => ringPoint(loft.ring(length + r0 * 0.7), a, -r0 * 0.55))
          .reverse(),
      );
    }
    sc.transform(from, m);
    m.multiply(new Matrix4().makeTranslation(0, -length, 0));
  });
}

/** The gauntlet's hand, in the hand's frame (from the wrist toward the knuckles; the back of the hand at +X, the thumb at +Z). */
export function hand(sc: Sculpt, style: ArmStyle, curl: number): void {
  if (sc.level === 'far') {
    // The far form: a closed mitten; the mid form has the near form's fingers on its coarser grids.
    const fist = hanging([
      [-0.01, 0.031, 0.04, 0.039],
      [0.08, 0.027, 0.052, 0.048],
      [0.11, 0.03, 0.05, 0.046, 0.0, -0.012],
      [0.13, 0.028, 0.042, 0.04, 0.0, -0.03],
    ]);
    plate(sc, { loft: fist, ts: [0, 0.05, 0.08, 0.11, 0.13], as: FULL(8), wrap: true, farRows: 5 });
    return;
  }
  const loft = hanging([
    [-0.01, 0.031, 0.04, 0.039],
    [0.03, 0.027, 0.048, 0.044],
    [0.065, 0.025, 0.054, 0.049],
    [0.095, 0.021, 0.053, 0.049],
  ]);
  sc.as('leather', () => {
    plate(sc, { loft, ts: [0, 0.05, 0.095], as: FULL(10), wrap: true, off: -0.002 });
  });
  const back = span(HALF - 1.62, HALF + 1.62, 8);
  // Five lames over the back of the hand from under the cuff (four for a mitten), each etched along its edge; or as many narrow ones as the
  // style asks, each roped along its edge (Lochner's, sfma29.151.2 151931: seven of about 1 cm between the cuff and the knuckles).
  const narrow = style.handLames;
  const count = narrow ?? (style.mitten ? 4 : 5);
  const from = narrow !== undefined ? -0.012 : style.mitten ? -0.008 : -0.02;
  lames(sc, {
    loft,
    as: back,
    from,
    to: narrow !== undefined ? 0.086 : 0.074,
    count,
    base: 0.002,
    step: style.mitten ? 0.004 : 0.0032,
    ...(style.banded ? { border: { share: style.mitten ? 0.25 : 0.4, role: ETCHED } } : {}),
    ...(narrow !== undefined ? { roll: 0.0013, roped: 420 } : {}),
  });
  // Gilt rivets at both ends of each of the hand's lames, where they hang on the leathers inside, as on the photographs' gauntlets.
  if (style.rivets && !style.mitten) {
    const h = ((narrow !== undefined ? 0.086 : 0.074) - from) / count;
    rivets(sc, loft, Array.from({ length: count }, (_, k) => [HALF - 1.1, HALF + 1.1].map((a) => [from + (k + 0.55) * h, a] as const)).flat(), 0.002 + 0.0032 * 0.65, undefined, narrow !== undefined ? 0.0022 : 0.0028);
  }
  // The knuckle plate, swelling over the knuckles; for separate fingers its edge toward the wrist is turned in a roped ridge across the hand.
  if (style.mitten) {
    plate(sc, { loft, ts: [0.07, 0.08, 0.09, 0.1], as: back, off: (t) => 0.006 + 0.006 * bump(t, 0.085, 0.012), edge: 0.005 });
  } else if (narrow !== undefined) {
    // Under narrow lames only a ridge over the knuckles, roped along its edge toward the wrist, the fingers straight under it (151931).
    plate(sc, { loft, ts: [0.083, 0.088, 0.094, 0.1], as: back, off: (t) => 0.0062 + 0.002 * bump(t, 0.09, 0.008), edge: 0.004, edges: 's', roll: 0.0024, roped: 380 });
  } else {
    plate(sc, { loft, ts: [0.07, 0.078, 0.088, 0.1], as: back, off: (t) => 0.0066 + 0.0035 * bump(t, 0.087, 0.012), edge: 0.004, edges: 's', roll: 0.0026, roped: 320 });
  }
  const curled = 0.1 + curl * 0.6;
  if (style.mitten) {
    // Mitten: the four fingers under shared lames, three joints.
    const m = new Matrix4().makeTranslation(0.003, -0.1, 0.002);
    const lengths = [0.04, 0.03, 0.026];
    lengths.forEach((length, j) => {
      m.multiply(new Matrix4().makeRotationZ(-curled * ([1.25, 1.5, 1.05][j] ?? 1)));
      const from = sc.vertexCount;
      const mitt = hanging([
        [0, 0.018, 0.052 - j * 0.003, 0.048 - j * 0.003, 0, 0, 2.6, 2.6],
        [length, 0.016, 0.049 - j * 0.003, 0.045 - j * 0.003, 0, 0, 2.6, 2.6],
      ]);
      plate(sc, { loft: mitt, ts: [0, length * 0.7, length], as: FULL(10), wrap: true, off: 0.002, role: (t, a) => (Math.cos(a - HALF) < -0.3 ? 'leather' : style.banded && t > length * 0.7 ? ETCHED : undefined), edge: 0.003, edges: 'e' });
      if (j === lengths.length - 1) {
        sc.as('steel', () => {
          sc.cap(
            new Vector3(0, -length, 0),
            FULL(10)
              .map((a) => ringPoint(mitt.ring(length), a, 0.002))
              .reverse(),
          );
        });
      }
      sc.transform(from, m);
      m.multiply(new Matrix4().makeTranslation(0, -length, 0));
    });
  } else {
    for (let i = 0; i < 4; i++) {
      const lengths = [0.036, 0.026, 0.022].map((l) => l * ([0.95, 1.05, 0.98, 0.8][i] ?? 1));
      // Under narrow lames the fingers fuller, side by side, their scales reaching over the joints (151931).
      const full = narrow !== undefined;
      finger(sc, new Matrix4().makeTranslation(0.004, -0.096 + Math.abs(i - 1.3) * 0.003, 0.036 - i * 0.0235), lengths, (full ? 0.0132 : 0.0118) - (i === 3 ? 0.0012 : 0), curled, true, true, style.knuckles, full ? 0.6 : 0);
    }
  }
  // The thumb, from the front edge of the hand by the wrist: scaled like the fingers, apart from them.
  const thumb = new Matrix4().makeTranslation(-0.002, -0.022, 0.04).multiply(new Matrix4().makeRotationX(-0.75)).multiply(new Matrix4().makeRotationY(-0.6));
  finger(sc, thumb, [0.04, 0.03, 0.026], 0.014, 0.1 + curl * 0.45, !style.mitten);
}
