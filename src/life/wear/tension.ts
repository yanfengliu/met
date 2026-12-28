/** Lasting creases in a top, where the seams pull on it or keep extra cloth from slipping down. Drawn on the sheet over the softer folds of the settled cloth. All lengths are metres on the pattern. */
import type { Body } from '../body/form.js';
import type { Paint } from '../draw/atlas.js';
import { B } from '../rig/skeleton.js';
import type { TopStyle } from './paint-tops.js';
import { ramp, rowStep } from './paint.js';
import type { TopPainters } from './paint.js';
import type { Hung, TopCut } from './top.js';

const rounded = (x: number): number => {
  const a = 1 - x * x;
  return a > 0 ? a * a * a : 0;
};

/** A tuck in cloth has a narrow dark hollow under a much rounder roll. The lip stands above it, so light from above catches the lip while the hollow sees less sky. */
function tuck(into: Paint, d: number, width: number, pull: number): void {
  if (pull <= 0 || d < -width || d > 3 * width) return;
  const t = d / width, hollow = rounded(t), lip = rounded((t - 1.15) / 1.8);
  into.raise += width * pull * (0.21 * lip - 0.15 * hollow);
  into.shade *= 1 - 0.35 * pull * hollow;
}

/** Where cloth doubles back: a thick rounded edge, then a shallow channel where the stitching presses it down. */
function binding(into: Paint, fromEdge: number, height: number, rib: boolean): void {
  if (height <= 0 || fromEdge > height + 0.018) return;
  const roll = rounded((fromEdge - 0.004) / 0.008), pressed = rounded((fromEdge - height) / (rib ? 0.011 : 0.008));
  into.raise += 0.0011 * roll - (rib ? 0.0017 : 0.0009) * pressed;
  into.shade *= 1 - 0.19 * pressed - 0.18 * rounded(fromEdge / 0.005);
}

export function tensionPaint(base: TopPainters, hung: Pick<Hung, 'garment' | 'trunk' | 'sleeves'>, body: Body, cut: TopCut, style: Omit<TopStyle, 'armpit' | 'edge'>): TopPainters {
  const { garment, trunk, sleeves } = hung, sleeve = sleeves[0], down = rowStep(garment, trunk), along = rowStep(garment, sleeve);
  const rib = style.rib === true, armhole = style.armhole, elbow = cut.sleeve - Math.abs(body.figure.offsets[B.forearm]?.[0] ?? 0.3);
  // A looser cut leaves more to gather. Thick cloth turns on a wider radius than a light shirt.
  const radius = 0.011 + cut.fabric.bend * 0.014, ease = 0.56 + Math.min(0.45, cut.chest * 15);
  const waist = Math.max(body.waist - 0.052, cut.bottom + (cut.grip?.[0] ?? 0) + 0.055);
  const lean = Math.sin(cut.seed * 1.73), bias = (lean < 0 ? -0.5 : 0.5) + lean * 0.5;
  return {
    yoke: (row, col, p, into) => {
      base.yoke(row, col, p, into);
      const [x, y, z] = p, up = y - body.armpit, inward = armhole - Math.abs(x);
      // The two sides of the armhole draw the cloth toward one another. The short upper fold runs toward the collar.
      const draw = ease * ramp(0.008, 0.035, up) * ramp(0.025, 0.068, Math.abs(z)) * rounded((inward - 0.043) / 0.092);
      tuck(into, up - 0.019 - (0.59 + 0.11 * Math.sign(x) * lean) * inward, radius, 0.76 * draw);
      const seam = inward + 0.24 * up;
      into.shade *= 1 - 0.16 * rounded(seam / 0.008);
    },
    trunk: (row, col, p, into) => {
      base.trunk(row, col, p, into);
      const [x, y, z] = p, edge = (trunk.rows - 1 - row) * down, above = edge - style.hem;
      binding(into, edge, style.hem, rib);
      if (above <= 0) return;
      const side = Math.abs(x), hand = Math.sign(x), front = z > 0, under = body.armpit - y;
      const free = ramp(0, 0.027, above) * ramp(0.004, 0.032, under) * ramp(0.013, 0.062, Math.abs(z));
      if (free === 0) return;
      // The opening and button band are doubled cloth. Folds end where they meet that stiffer strip.
      const opening = cut.open;
      const band = opening === undefined ? style.placket : opening[2] + (opening[1] - opening[2]) * ramp(cut.bottom, body.armpit, y) + 0.028;
      const held = front && band !== undefined ? ramp(band, band + 0.024, side) : 1;
      const full = ease * free * held;
      const inward = armhole - side, tilt = hand * bias;
      // On the side pulled tighter the short upper branch dwindles and the lower one runs farther down the chest. Across the back a single broader fold leads toward the spine.
      if (front) {
        const fan = full * ramp(0.012, 0.07, side);
        const short = rounded((inward - 0.032 - 0.01 * tilt) / (0.091 + 0.023 * tilt));
        const long = rounded((inward - 0.052 + 0.014 * tilt) / (0.145 - 0.027 * tilt));
        tuck(into, 0.024 + (0.25 + 0.12 * tilt) * inward - under, radius, 0.55 * fan * short);
        tuck(into, 0.031 + 0.006 * tilt + (0.72 - 0.19 * tilt + 0.9 * inward) * inward - under, radius * 1.17, (0.86 - 0.08 * tilt) * fan * long);
      } else {
        const acrossBack = full * ramp(0.006, 0.045, side) * rounded((inward - 0.067 - 0.012 * tilt) / 0.172);
        tuck(into, 0.028 + (0.48 + 0.13 * tilt) * inward - under, radius * 1.24, 0.72 * acrossBack);
      }
      // Over the hips one side takes the weight first. The longer fold sags in the middle and a shorter one returns from the opposite seam.
      const across = x / armhole, slope = (front ? 0.024 : -0.018) + lean * 0.022;
      const rise = y - waist - slope * across - 0.042 * across * across;
      tuck(into, rise, radius * 1.18, full * rounded((across + 0.28) / 1.33));
      tuck(into, y - waist + 0.048 + 0.038 * across - 0.062 * across * across, radius, full * rounded((across - 0.52) / 1.12));
      if (rib) tuck(into, above - 0.026 - 0.023 * across * across, radius * 1.25, full * 0.85);
    },
    sleeve: (row, col, p, into) => {
      base.sleeve(row, col, p, into);
      const edge = (sleeve.rows - 1 - row) * along, above = edge - style.cuff;
      binding(into, edge, style.cuff, rib);
      if (above <= 0) return;
      // Column four faces forward. The front bunches inside a bent elbow, the back stretches smooth. The creases spiral part way round the arm.
      const angle = ((col - 4) / sleeve.cols) * Math.PI * 2, front = Math.cos(angle), outer = Math.sin(angle);
      const free = ramp(0, 0.018, row * along) * ramp(0, 0.016, above), twist = Math.sign(p[0]) * lean;
      const inside = free * ramp(-0.42, 0.68, front), bend = edge - elbow;
      if (elbow > 0) {
        // Two shorter folds die out on opposite sides of the bend, leaving the outside of the sleeve under tension.
        const lower = rounded((outer - 0.24 + 0.25 * twist) / 1.1), upper = rounded((outer + 0.31 + 0.2 * twist) / 1.05);
        tuck(into, bend - 0.006 - 0.009 * twist - (0.036 + 0.009 * twist) * outer + 0.009 * outer * outer, radius * 1.14, 0.8 * inside);
        tuck(into, bend + 0.041 + 0.022 * outer - 0.009 * twist, radius, 0.66 * inside * lower);
        tuck(into, bend - 0.06 + 0.026 * outer - 0.01 * twist, radius, 0.52 * inside * upper);
      }
      const short = elbow <= 0;
      tuck(into, above - (short ? 0.018 : 0.035) - 0.016 * front - 0.009 * twist * outer, radius, free * (short ? 0.55 : 0.87) * (0.75 + 0.25 * outer));
      if (rib) tuck(into, above - 0.082 + 0.032 * front, radius * 1.25, free * (0.51 + 0.35 * outer));
    },
  };
}
