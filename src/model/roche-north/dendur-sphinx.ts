/**
 * The pieces that stand round the Temple of Dendur on their own blocks, in forms of their own: the Sphinx of Hatshepsut (The Met 31.3.166), a lion lying on a granite
 * base with the queen's face in a striped headcloth, and the two bronze crabs that bore the Alexandrian obelisk (81.2.1 and 81.2.2). The sphinx is measured in The Met's
 * photographs of it from the front and from its right side, scaled by its 3.43 m of length (docs/research/dendur.md, What stands round it); the crabs are read from
 * interior-images.md #16, and what that does not show is an estimate.
 * Every part is a closed loft, `x` across, `y` up and `z` toward the front, in metres; the whole is brought to the unit box that ../collection/place.ts scales.
 */
import { Vector3 } from 'three';
import type { BufferGeometry } from 'three';

import { MeshBuilder } from '../lib/builder.js';
import { memo } from './shapes.js';

type Ring = readonly Vector3[];
const TAU = 2 * Math.PI;

/** A closed solid through rings of equally many points. Seen from the last ring's side, each runs counter-clockwise. */
function solid(b: MeshBuilder, rings: readonly Ring[]): void {
  b.grid(rings, { wrapU: true });
  for (const end of [0, rings.length - 1]) {
    const ring = rings[end] ?? [];
    const centre = ring.reduce((v, p) => v.add(p), new Vector3()).multiplyScalar(1 / Math.max(1, ring.length));
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length];
      if (q) b.polygon(end === 0 ? [centre, q, p] : [centre, p, q]);
    });
  }
}

/** A ring lying level at `y`: half widths `rx` and `rz` round (`cx`, `cz`), squarer the smaller `round` is. */
const level = (n: number, y: number, cx: number, cz: number, rx: number, rz: number, round = 1): Ring => Array.from({ length: n }, (_, i) => {
  const [s, c] = [Math.sin((TAU * i) / n), Math.cos((TAU * i) / n)];
  return new Vector3(cx + rx * Math.sign(s) * Math.abs(s) ** round, y, cz + rz * Math.sign(c) * Math.abs(c) ** round);
});

/** A section across at `z` of something that lies on the base: flat below, `half` wide, round over the top. */
const lying = (n: number, z: number, cx: number, half: number, foot: number, top: number, toes = 0): Ring => Array.from({ length: n }, (_, i) => {
  const a = (TAU * (i + 0.5)) / n;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const waist = foot + 0.42 * (top - foot);
  const x = half * Math.sign(c) * Math.abs(c) ** (s > 0 ? 0.8 : 0.35);
  const y = s > 0 ? waist + (top - waist) * s ** 0.85 : waist - (waist - foot) * Math.min(1, -1.5 * s);
  return new Vector3(cx + x, y - (s > 0 ? toes * Math.abs(Math.sin((2 * Math.PI * x) / half)) : 0), z);
});

const at = (points: readonly (readonly [number, number])[], v: number): number => {
  for (const [k, [x1, y1]] of points.entries()) {
    if (v > x1 && k < points.length - 1) continue;
    const [x0, y0] = points[Math.max(0, k - 1)] ?? [x1, y1];
    return x1 === x0 ? y1 : y0 + (y1 - y0) * Math.min(1, Math.max(0, (v - x0) / (x1 - x0)));
  }
  return 0;
};
const bump = (v: number, middle: number, wide: number): number => Math.exp(-(((v - middle) / wide) ** 2));
const smooth = (from: number, to: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** The granite base, and the ground the lion lies on. */
const BASE = 0.325;
const FOOT = BASE - 0.012;

/** The breast by height: its half width, and how far its front and its back stand from the base's middle. */
const BREAST = {
  half: [[0.31, 0.47], [0.5, 0.465], [0.65, 0.455], [0.8, 0.435], [0.95, 0.395], [1.05, 0.355], [1.12, 0.3], [1.16, 0.2]],
  front: [[0.31, 0.87], [0.5, 0.8], [0.66, 0.735], [0.83, 0.635], [0.95, 0.562], [1.05, 0.5], [1.12, 0.44], [1.16, 0.37]],
  back: [[0.31, -0.62], [0.8, -0.58], [1, -0.4], [1.1, -0.2], [1.16, 0.05]],
} as const;

/** The headcloth: its half width by height, straight from the crown's corners to the wings' (0.92 m apart), and how far back it reaches. The wings' front is one plane. */
const CLOTH = {
  half: [[1.155, 0.445], [1.168, 0.46], [1.18, 0.456], [1.587, 0.249], [1.6, 0.225], [1.62, 0.15], [1.632, 0.05]],
  back: [[1.155, 0.1], [1.3, 0.105], [1.4, 0.13], [1.5, 0.165], [1.58, 0.23], [1.62, 0.3], [1.632, 0.38]],
  front: 0.42,
} as const;

/** The head before the wings' plane, by height: half as wide, and as far forward on its middle without the nose. The crown's band stands proud of the brow. */
const HEAD = {
  half: [[1.1, 0.1], [1.17, 0.108], [1.2, 0.12], [1.25, 0.15], [1.3, 0.172], [1.36, 0.186], [1.42, 0.19], [1.473, 0.191], [1.48, 0.199], [1.54, 0.222], [1.587, 0.245], [1.615, 0.2], [1.632, 0.12], [1.64, 0.03]],
  front: [[1.1, 0.55], [1.15, 0.585], [1.18, 0.65], [1.2, 0.668], [1.225, 0.664], [1.3, 0.656], [1.36, 0.648], [1.42, 0.642], [1.473, 0.632], [1.48, 0.648], [1.555, 0.626], [1.6, 0.585], [1.63, 0.51], [1.64, 0.44]],
  nose: [[1.284, 0], [1.293, 0.026], [1.304, 0.058], [1.313, 0.068], [1.33, 0.06], [1.36, 0.034], [1.395, 0.013], [1.43, 0]],
  wide: [[1.293, 0.036], [1.313, 0.031], [1.33, 0.023], [1.36, 0.016], [1.42, 0.018]],
} as const;
const rounded = (t: number, power: number): number => Math.max(0, 1 - Math.min(1, Math.abs(t)) ** power) ** (1 / power);

/** How far forward the head stands at `x` across and `y` up: brows, lidded eyes, nose, lips and chin, or the crown over them. */
function face(x: number, y: number): number {
  const a = Math.abs(x);
  let z = CLOTH.front - 0.02 + (at(HEAD.front, y) - CLOTH.front + 0.02) * rounded(x / at(HEAD.half, y), 2.4);
  if (y > 1.475) return z;
  z += at(HEAD.nose, y) * bump(a, 0, at(HEAD.wide, y));
  z += 0.009 * bump(y, 1.443 - 2.4 * (a - 0.085) ** 2, 0.008) * smooth(0.012, 0.035, a) * smooth(0.175, 0.15, a);
  const lid = 1 - ((a - 0.093) / 0.054) ** 2 - ((y - 1.402 + 0.06 * (a - 0.093)) / 0.0185) ** 2;
  z += -0.024 * bump(y, 1.405, 0.027) * bump(a, 0.09, 0.056) + (lid > 0 ? 0.012 * Math.sqrt(lid) : 0) + 0.011 * bump(lid, -0.45, 0.3);
  z += 0.007 * bump(a, 0.105, 0.05) * bump(y, 1.33, 0.04);
  const lips = Math.sqrt(Math.max(0, 1 - (a / 0.067) ** 2));
  z += lips * (0.017 * bump(y, 1.26, 0.0085) + 0.016 * bump(y, 1.237, 0.009) - 0.012 * bump(y, 1.2485, 0.0045)) - 0.007 * bump(a, 0.072, 0.014) * bump(y, 1.25, 0.016);
  return z + 0.014 * bump(a, 0, 0.05) * bump(y, 1.203, 0.018);
}

function head(b: MeshBuilder): void {
  // The headcloth, pleated: every other ring lies a little in.
  const pleats = Array.from({ length: 30 }, (_, k) => 1.18 + 0.0137 * k);
  solid(b, [1.155, 1.168, ...pleats, 1.587, 1.6, 1.612, 1.624, 1.632].map((y, j) => {
    const pleat = y > 1.17 && y < 1.58 && j % 2 === 0 ? 0.006 : 0;
    const [half, front, back] = [at(CLOTH.half, y) - pleat, CLOTH.front - pleat, at(CLOTH.back, y) + pleat];
    const right = [[0.16, front], [half - 0.045, front], [half - 0.01, front - 0.003], [half, front - 0.014]].map(([x = 0, z = 0]) => new Vector3(Math.min(x, half), y, z));
    for (const t of [18, 36, 54, 72]) right.push(new Vector3(half * Math.cos((t * Math.PI) / 180), y, front - 0.014 - (front - 0.014 - back) * Math.sin((t * Math.PI) / 180)));
    return [...right, new Vector3(0, y, back), ...right.map((p) => new Vector3(-p.x, p.y, p.z)).reverse()];
  }));
  // The face and the crown over it.
  const across = 38;
  const heights = [1.1, 1.14, 1.165, 1.18, 1.193, 1.206, 1.218, 1.229, 1.238, 1.244, 1.2485, 1.253, 1.26, 1.268, 1.278, 1.286, 1.295, 1.304, 1.313, 1.323, 1.335, 1.349, 1.362, 1.374, 1.382, 1.389, 1.396, 1.403, 1.41, 1.417, 1.424, 1.432, 1.44, 1.449, 1.46, 1.473, 1.48, 1.51, 1.54, 1.565, 1.587, 1.605, 1.62, 1.632, 1.64];
  solid(b, heights.map((y) => {
    const half = at(HEAD.half, y);
    const ring = Array.from({ length: across + 1 }, (_, i) => {
      const s = (2 * i) / across - 1;
      const x = half * (0.6 * s + 0.4 * Math.sin((s * Math.PI) / 2));
      return new Vector3(x, y, face(x, y));
    });
    return [...ring, new Vector3(0.6 * half, y, CLOTH.front - 0.06), new Vector3(-0.6 * half, y, CLOTH.front - 0.06)];
  }));
  solid(b, [[0.95, 0.15, 0.13], [1.12, 0.128, 0.115], [1.2, 0.12, 0.12]].map(([y = 0, rx = 0, rz = 0]) => level(12, y, 0, 0.42, rx, rz)));
  for (const side of [-1, 1]) {
    // The lids' edges round the eye, which is 11 cm long.
    for (const [rise, r] of [[0.0195, 0.0045], [-0.0165, 0.003]] as const) {
      solid(b, Array.from({ length: 11 }, (_, k) => {
        const t = k / 10;
        const [x, y] = [side * (0.093 + side * 0.055 * (2 * t - 1)), 1.402 - 0.06 * side * 0.055 * (2 * t - 1) + rise * Math.sin(Math.PI * t) ** 0.8];
        const [thin, z] = [r * (0.35 + 0.65 * Math.sin(Math.PI * t)), face(x, y)];
        return Array.from({ length: 6 }, (_, i) => new Vector3(x, y - thin * Math.sin((TAU * i) / 6), z + thin * (0.2 + Math.cos((TAU * i) / 6))));
      }));
    }
    // An ear: an oval plate before the cloth, hollow inside its rim.
    const ear = [[0.41, 0.8, 0], [0.45, 1, 0], [0.468, 0.92, 0], [0.47, 0.72, 0], [0.458, 0.5, 0.004]] as const;
    solid(b, ear.map(([z, size, drop]) => Array.from({ length: 12 }, (_, i) => {
      const [c, s] = [Math.cos((TAU * i) / 12), Math.sin((TAU * i) / 12)];
      return new Vector3(side * 0.212 + size * (0.034 + 0.008 * s) * c + side * 0.012 * s, 1.388 - drop + 0.075 * size * s, z + 0.3 * side * 0.034 * size * c);
    })));
    // A lappet: the cloth's front end laid down the breast, its inner edge upright, its outer one drawn in from the wing's corner, its foot rounded.
    const out = [[0.83, 0.18], [0.834, 0.215], [0.848, 0.25], [0.875, 0.28], [0.92, 0.305], [0.98, 0.32], [1.04, 0.34], [1.09, 0.375], [1.13, 0.415], [1.16, 0.445]] as const;
    solid(b, [0.83, 0.834, 0.848, 0.866, 0.885, 0.91, 0.935, 0.96, 0.985, 1.01, 1.035, 1.06, 1.085, 1.11, 1.135, 1.16].map((y, j) => {
      const [from, to] = [0.137, at(out, y)];
      const plane = 0.427 + 0.61 * (1.19 - y) - (j % 2 === 0 && j > 1 ? 0.004 : 0) - (j === 0 ? 0.012 : 0);
      // Bent back round the breast, and flat again under the wing, whose corner its own meets.
      const bend = 1.5 * (1 - 0.8 * smooth(1, 1.13, y));
      const top = Array.from({ length: 7 }, (_, i) => {
        const x = from + ((to - from) * i) / 6;
        const edge = i === 0 || i === 6 ? 0.012 : 0;
        return new Vector3(side * x, y, plane - edge - bend * Math.max(0, x - 0.15) ** 1.5);
      });
      const thick = 0.09 + 0.16 * smooth(0.95, 1.1, y);
      const under = [to - 1.15 * (thick - 0.09), from].map((x) => new Vector3(side * x, y, plane - thick - bend * Math.max(0, x - 0.15) ** 1.5));
      const ring = [...top, ...under];
      return side > 0 ? ring : ring.reverse();
    }));
  }
  // The false beard, wider and further forward below; its foot slants, so that it shows from before.
  solid(b, [[0, 1], [0.04, 1], [0.35, 1], [0.7, 1], [0.97, 1], [1, 0.95]].map(([down = 0, size = 0]) => {
    const t = 1 - down;
    const wide = (0.075 - 0.013 * t) * size;
    const [z0, z1] = [0.655 - 0.1 * t, 0.814 - 0.112 * t - (1 - size) * 0.2];
    const [y0, y1] = [0.873 + 0.317 * t, 0.925 + 0.27 * t];
    return [[-1, 0], [-1, 0.9], [-0.9, 1], [0.9, 1], [1, 0.9], [1, 0]].map(([x = 0, f = 0]) => new Vector3(x * wide, y0 + (y1 - y0) * f, z0 + (z1 - z0) * f));
  }).reverse());
  // The queue the cloth is gathered in, down the back.
  solid(b, [[-0.297, 0.028, 1.055], [-0.285, 0.036, 1.062], [-0.15, 0.045, 1.098], [0, 0.056, 1.142], [0.13, 0.07, 1.2]].map(([z = 0, r = 0, y = 0]) => Array.from({ length: 9 }, (_, i) => new Vector3(r * Math.cos((TAU * i) / 9), y - 0.02 + 0.9 * r * Math.sin((TAU * i) / 9), z))));
}

function lion(b: MeshBuilder): void {
  // The base, its arrises worn.
  solid(b, [[0, 0.99], [0.02, 1], [BASE - 0.018, 0.997], [BASE, 0.98]].map(([y = 0, s = 1]) => level(28, y, 0, 0, 0.514 * s, 1.715 * (0.75 + 0.25 * s), 0.12)));
  // The breast and shoulders, broad below and drawn in under the head.
  solid(b, [FOOT, 0.42, 0.52, 0.62, 0.72, 0.81, 0.89, 0.96, 1.02, 1.07, 1.11, 1.14, 1.16].map((y) => {
    const [half, front, back] = [at(BREAST.half, y), at(BREAST.front, y), at(BREAST.back, y)];
    return Array.from({ length: 30 }, (_, i) => {
      const [s, c] = [Math.sin((TAU * i) / 30), Math.cos((TAU * i) / 30)];
      const power = c > 0 ? 0.86 : 1.12;
      return new Vector3(half * Math.sign(s) * Math.abs(s) ** power, y, 0.2 + (c > 0 ? front - 0.2 : 0.2 - back) * Math.sign(c) * Math.abs(c) ** power);
    });
  }));
  // The trunk, drawn in at the loins.
  const trunk = [[-1.68, 0.1, 0.5], [-1.63, 0.22, 0.68], [-1.54, 0.31, 0.8], [-1.42, 0.36, 0.89], [-1.25, 0.38, 0.955], [-1.08, 0.37, 0.98], [-0.85, 0.36, 0.982], [-0.6, 0.355, 0.99], [-0.35, 0.36, 1.02], [-0.1, 0.38, 1.065], [0.1, 0.36, 1.12], [0.25, 0.28, 1.14]] as const;
  solid(b, trunk.map(([z, half, top]) => lying(20, z, 0, half, FOOT, top)));
  for (const side of [-1, 1]) {
    // A foreleg from the elbow to the paw, four toes side by side before it and the fifth on its inner side.
    const leg = [[0.1, 0.07, 0.48], [0.24, 0.13, 0.62], [0.45, 0.155, 0.69], [0.65, 0.152, 0.678], [0.85, 0.147, 0.632], [1.05, 0.143, 0.602], [1.22, 0.148, 0.585], [1.36, 0.156, 0.575], [1.45, 0.156, 0.548], [1.5, 0.14, 0.5]] as const;
    solid(b, leg.map(([z, half, top]) => lying(14, z, side * 0.33, half, FOOT, top)));
    const toe = (x: number, z: number, size: number): void => {
      solid(b, [[FOOT, 0.041, 0.062], [0.38, 0.044, 0.07], [0.47, 0.043, 0.066], [0.525, 0.039, 0.06], [0.556, 0.026, 0.044], [0.567, 0.008, 0.014]].map(([y = 0, rx = 0, rz = 0]) => level(9, FOOT + (y - FOOT) * size, side * x, z - 0.25 * Math.max(0, y - 0.47), rx * size, rz * size, 0.8)));
    };
    for (const k of [0, 1, 2, 3]) toe(0.212 + 0.079 * k, 1.515 - (k === 0 || k === 3 ? 0.012 : 0), 1);
    toe(0.172, 1.39, 0.86);
    // Haunch and hind foot.
    solid(b, [[FOOT, 0.86], [0.42, 0.95], [0.54, 0.995], [0.66, 1], [0.77, 0.94], [0.86, 0.8], [0.93, 0.58], [0.965, 0.34], [0.978, 0.1]].map(([y = 0, s = 0]) => level(18, y, side * (0.31 - 0.1 * smooth(0.7, 0.98, y)), -1.24 - 0.02 * smooth(0.6, 0.98, y), 0.185 * s, 0.4 * s, 0.94)));
    solid(b, [[-1.05, 0.05, 0.42], [-0.98, 0.074, 0.462], [-0.86, 0.082, 0.476], [-0.76, 0.08, 0.468], [-0.71, 0.066, 0.44], [-0.69, 0.04, 0.39]].map(([z = 0, half = 0, top = 0]) => lying(12, z, side * 0.418, half, FOOT, top, z > -0.8 ? 0.012 : 0)));
  }
  // The tail, along the base and up over the right haunch.
  const path = [[0.1, 0.52, -1.655], [0.27, 0.41, -1.66], [0.4, 0.37, -1.6], [0.462, 0.365, -1.46], [0.472, 0.366, -1.28], [0.476, 0.4, -1.1], [0.478, 0.5, -0.95], [0.468, 0.64, -0.85], [0.44, 0.78, -0.83], [0.385, 0.89, -0.88], [0.31, 0.955, -0.97], [0.24, 0.978, -1.07]].map(([x = 0, y = 0, z = 0]) => new Vector3(-x, y, z));
  solid(b, path.map((p, k) => {
    const way = new Vector3().subVectors(path[Math.min(k + 1, path.length - 1)] ?? p, path[Math.max(k - 1, 0)] ?? p).normalize();
    const out = new Vector3(0, 1, 0).cross(way).normalize();
    const up = new Vector3().crossVectors(way, out);
    return Array.from({ length: 7 }, (_, i) => p.clone().addScaledVector(out, 0.037 * Math.cos((TAU * i) / 7)).addScaledVector(up, 0.037 * Math.sin((TAU * i) / 7)));
  }));
}

/** One bronze crab: a low domed shell, two claws bent in before it, and the stumps of its legs. */
function crabOf(b: MeshBuilder): void {
  solid(b, [[0, 0.62], [0.12, 0.88], [0.34, 1], [0.52, 0.97], [0.72, 0.82], [0.9, 0.52], [1, 0.16]].map(([y = 0, s = 0]) => level(20, y, 0, -0.06, 0.34 * s, 0.4 * s, 0.86)));
  for (const side of [-1, 1]) {
    for (const [k, z] of [-0.3, -0.12, 0.06].entries()) {
      const reach = 0.5 - 0.03 * Math.abs(k - 1);
      solid(b, [[0.22, 0.13, 0.52], [0.36, 0.1, 0.5], [reach - 0.03, 0.08, 0.36], [reach, 0.05, 0.28]].map(([x = 0, r = 0, y = 0]) => Array.from({ length: 7 }, (_, i) => {
        // Rings across `x`: on the left the other way about, to face outward.
        const a = (side * TAU * i) / 7;
        return new Vector3(side * x, y + r * 1.3 * Math.cos(a), z - 0.03 * k + 0.6 * r * Math.sin(a));
      })));
    }
    solid(b, [[0.12, 0.3, 0.07, 0.5], [0.24, 0.36, 0.1, 0.44], [0.36, 0.32, 0.12, 0.42], [0.45, 0.22, 0.09, 0.4], [0.5, 0.13, 0.04, 0.38]].map(([z = 0, x = 0, r = 0, y = 0]) => Array.from({ length: 9 }, (_, i) => new Vector3(side * x + r * Math.cos((TAU * i) / 9), y + 1.5 * r * Math.sin((TAU * i) / 9), z))));
  }
}

/** Brings a form to the unit box: `x` and `z` within half a metre of its middle, `y` from 0 to 1. */
function unit(b: MeshBuilder): BufferGeometry {
  const form = b.build();
  const box = form.boundingBox;
  if (!box) throw new Error('A form without bounds.');
  const size = box.getSize(new Vector3());
  form.translate(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  form.scale(1 / size.x, 1 / size.y, 1 / size.z);
  form.computeBoundingBox();
  form.computeBoundingSphere();
  return form;
}

/** Both crabs have one form, each at its own size. */
const crab = (): BufferGeometry => memo('dendur-crab', () => { const b = new MeshBuilder(); crabOf(b); return unit(b); });

const FORMS = new Map<number, () => BufferGeometry>([
  [544442, () => memo('dendur-sphinx', () => { const b = new MeshBuilder(); lion(b); head(b); return unit(b); })],
  [551893, () => crab()],
  [551894, () => crab()],
]);

/** The own form of a piece in gallery 131, if it has one here. */
export const dendurForm = (id: number): BufferGeometry | undefined => FORMS.get(id)?.();
