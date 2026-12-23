/**
 * Leaf outlines for the leaf atlas (./leaf-atlas.ts): for a point of a leaf's own plane, how far it lies inside the outline, how near it is to a vein, and
 * which way the blade tilts there. A leaf is one unit long, its stalk joins it at the origin and its tip points to +y.
 * Sizes and shapes are the species' usual ones (choices, not measured): London plane, little-leaf linden, elm and oak for the park, box, southern magnolia.
 */

export interface LeafPoint {
  /** Distance to the outline in leaf lengths: positive inside. */
  inside: number;
  /** 0 away from the veins, 1 on one. */
  vein: number;
  /** The blade's tilt: across the leaf, and along it. */
  tiltX: number;
  tiltY: number;
}

export interface LeafShape {
  /** Half the leaf's width at its widest, and how far it reaches back past its stalk, in leaf lengths. */
  readonly half: number;
  readonly back: number;
  readonly at: (x: number, y: number, out: LeafPoint) => void;
}

const TABLE = 720;

/** One lobe of a hand-shaped leaf: its direction from the tip's (degrees), its length and how blunt it is. */
interface Lobe {
  readonly at: number;
  readonly length: number;
  readonly blunt: number;
}

/** A leaf with lobes spread like fingers from the stalk, their edges cut into coarse teeth. */
function handLeaf(lobes: readonly Lobe[], web: number, teeth: number): LeafShape {
  const radius = new Float32Array(TABLE + 1);
  for (let k = 0; k <= TABLE; k += 1) {
    const angle = (k / TABLE) * 360 - 180;
    let r = web * (0.8 + 0.2 * Math.cos((angle * Math.PI) / 180));
    for (const lobe of lobes) {
      const off = Math.abs(angle - lobe.at);
      if (off > 62) continue;
      const a = (off * Math.PI) / 180;
      // Two straight edges meeting at the lobe's tip, cut by teeth that lean toward the tip.
      const edge = lobe.length / (Math.cos(a) + Math.sin(a) * lobe.blunt);
      const saw = 1 - ((off / 9 + 0.35) % 1);
      r = Math.max(r, edge * (1 - teeth * saw * Math.min(1, off / 6)));
    }
    radius[k] = r;
  }
  let half = 0;
  let back = 0;
  radius.forEach((r, k) => {
    const angle = ((k / TABLE) * 360 - 180) * (Math.PI / 180);
    half = Math.max(half, r * Math.abs(Math.sin(angle)));
    back = Math.max(back, -r * Math.cos(angle));
  });
  const at = (x: number, y: number, out: LeafPoint): void => {
    const rho = Math.hypot(x, y);
    const angle = (Math.atan2(x, y) * 180) / Math.PI;
    const step = ((angle + 180) / 360) * TABLE;
    const i = Math.min(TABLE - 1, Math.floor(step));
    const r0 = radius[i] ?? 0;
    const r1 = radius[i + 1] ?? r0;
    const r = r0 + (r1 - r0) * (step - i);
    // The steeper the outline runs against the ray, the nearer it is than the ray says.
    const slope = ((r1 - r0) * TABLE) / (2 * Math.PI) / Math.max(0.05, r);
    out.inside = (r - rho) / Math.sqrt(1 + Math.min(9, slope * slope));
    out.vein = 0;
    if (out.inside < 0) return;
    let vein = 0;
    let nearest = 999;
    let side = 0;
    for (const lobe of lobes) {
      const off = angle - lobe.at;
      if (Math.abs(off) < Math.abs(nearest)) {
        nearest = off;
        side = off;
      }
      const a = (off * Math.PI) / 180;
      if (Math.abs(off) < 40) {
        vein = Math.max(vein, 1 - Math.abs(rho * Math.sin(a)) / 0.012);
        // Side veins leave each main one at about 45 degrees.
        const along = rho * Math.cos(a);
        const across = Math.abs(rho * Math.sin(a));
        const phase = (((along - across) / 0.13) % 1 + 1) % 1;
        if (along > 0.15 && across < 0.22) vein = Math.max(vein, 0.55 * (1 - Math.min(phase, 1 - phase) / 0.05));
      }
    }
    out.vein = Math.max(0, vein);
    // Each lobe folds a little along its own vein and runs smoothly into the next.
    out.tiltX = side === 0 ? 0 : Math.sign(side) * 0.24 * Math.max(0, 1 - Math.abs(side) / 27);
    out.tiltY = -0.3 * Math.max(0, rho - 0.45);
  };
  return { half, back, at };
}

/** A leaf along one midrib: half its width at even steps from base to tip, how far lobes run back past the stalk, and the depth of its teeth. */
export function ribLeaf(halfWidths: readonly number[], back: number, teeth: number, veins: number, fold: number): LeafShape {
  const steps = halfWidths.length - 1;
  const width = (t: number): number => {
    if (t <= 0 || t >= 1) return 0;
    const at = t * steps;
    const i = Math.min(steps - 1, Math.floor(at));
    const f = at - i;
    const p0 = halfWidths[Math.max(0, i - 1)] ?? 0;
    const p1 = halfWidths[i] ?? 0;
    const p2 = halfWidths[i + 1] ?? 0;
    const p3 = halfWidths[Math.min(steps, i + 2)] ?? 0;
    return Math.max(0, p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0))));
  };
  const at = (x: number, y: number, out: LeafPoint): void => {
    const t = (y + back) / (1 + back);
    const s = Math.abs(x);
    if (t <= -0.08 || t >= 1.08) {
      out.inside = -Math.max(t <= 0 ? -t : t - 1, s);
      out.vein = 0;
      out.tiltX = 0;
      out.tiltY = 0;
      return;
    }
    const w = width(Math.min(0.9999, Math.max(0.0001, t)));
    const slope = (width(Math.min(0.999, t + 0.01)) - width(Math.max(0.001, t - 0.01))) / 0.02;
    const saw = ((t * 17 + 0.2) % 1 + 1) % 1;
    let inside = (w * (1 - teeth * saw) - s) / Math.sqrt(1 + Math.min(12, slope * slope));
    // The notch between a heart's lobes, at the stalk.
    if (back > 0 && y < 0) inside = Math.min(inside, s + y * 0.8 + 0.004);
    out.inside = Math.min(inside, (1.0 - t) * 0.6 + 0.004);
    const phase = (((y - s * 0.75) * veins) % 1 + 1) % 1;
    out.vein = Math.max(0, 1 - s / 0.014, y > 0.02 ? 0.5 * (1 - Math.min(phase, 1 - phase) / 0.07) : 0);
    out.tiltX = Math.max(-1, Math.min(1, x / 0.05)) * fold;
    out.tiltY = -0.45 * Math.max(0, y - 0.5);
  };
  return { half: Math.max(...halfWidths) * 1.04, back, at };
}

/** London plane: five broad lobes with coarse teeth. */
export const PLANE_LEAF = handLeaf(
  [
    { at: 0, length: 1, blunt: 1.55 },
    { at: -52, length: 0.88, blunt: 1.6 },
    { at: 52, length: 0.88, blunt: 1.6 },
    { at: -104, length: 0.55, blunt: 1.5 },
    { at: 104, length: 0.55, blunt: 1.5 },
  ],
  0.44,
  0.07,
);
/** Little-leaf linden: a heart with a drawn-out tip and fine teeth. */
export const LINDEN_LEAF = ribLeaf([0, 0.36, 0.45, 0.45, 0.4, 0.31, 0.2, 0.1, 0.03, 0], 0.12, 0.05, 7, 0.22);
/** The park's elms and oaks, taken together: a long oval with toothed edges. */
export const PARK_LEAF = ribLeaf([0, 0.17, 0.26, 0.3, 0.3, 0.27, 0.21, 0.13, 0.05, 0], 0, 0.09, 9, 0.25);
/** Box and the low shrubs: small plain ovals. */
export const BOX_LEAF = ribLeaf([0, 0.2, 0.28, 0.31, 0.32, 0.31, 0.29, 0.24, 0.15, 0], 0, 0, 5, 0.12);
/** One petal of an azalea's flower, widest near its end. */
export const PETAL = ribLeaf([0, 0.1, 0.17, 0.25, 0.32, 0.36, 0.37, 0.33, 0.22, 0], 0, 0, 4, 0.1);
