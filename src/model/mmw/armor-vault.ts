/**
 * The vault of the Arms and Armor Court (docs/research/interior-images.md #P7, #77 and #78): a barrel 13.2 m across, cut on each side by five smooth
 * lunettes as wide as the bays, an enriched rib on each groin, coffered panels in the spandrels and two enriched bands along the plain crown.
 * One bay of one side is one geometry, front toward +Z, its foot on the wall's plane and its x from the window's axis; the court stands ten of them.
 */
import { Matrix4 } from 'three';
import type { BufferGeometry } from 'three';

import { BAY, CORNICE_FOOT, CORNICE_TOP, GROIN_TOP, groinHalf, middles, SILL, SPRING, UPPER_HALF, WALL_HALF, WINDOW_HALF, WINDOW_SPRING } from './armor-dims.js';
import { Pen, section, tone } from './armor-mesh.js';
import type { P2, P3 } from './armor-mesh.js';
import { ORNAMENT } from './armor-relief.js';
import { arc, barrelSkin, divided, strip } from './armor-strip.js';

/** Off-white plaster: the walls of #78 read a neutral white against the limestone's 0.55 of them. */
export const PLASTER = tone('#e9e7e1');
const R = UPPER_HALF;
const skin = barrelSkin(R, SPRING);
/** Stretches along half a groin. */
const STEPS = 18;
/** The glass stands this far behind the wall's face, at the end of a plain reveal. */
export const REVEAL = 0.3;

/** The bands along the crown begin at 57.4° up the barrel, and the panels end this far below them. */
export const BAND_FOOT = (57.4 * Math.PI * R) / 180;
const PANEL_TOP = BAND_FOOT - 0.36;

/** Points at even steps along a curve given at `fine` places. */
function evenly(curve: (t: number) => P2, steps: number): P2[] {
  const fine = 400;
  const points = Array.from({ length: fine + 1 }, (_, k) => curve(k / fine));
  const lengths = [0];
  points.forEach((p, k) => {
    const last = points[k - 1];
    if (last !== undefined) lengths.push((lengths[k - 1] ?? 0) + Math.hypot(p[0] - last[0], p[1] - last[1]));
  });
  const total = lengths[fine] ?? 1;
  let k = 0;
  return Array.from({ length: steps + 1 }, (_, i): P2 => {
    const want = (total * i) / steps;
    while (k < fine - 1 && (lengths[k + 1] ?? 0) < want) k += 1;
    const [a, b] = [points[k] ?? [0, 0], points[k + 1] ?? [0, 0]];
    const t = Math.min(1, Math.max(0, (want - (lengths[k] ?? 0)) / ((lengths[k + 1] ?? 1) - (lengths[k] ?? 0) || 1)));
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  });
}

/** Half a groin from its foot to the lunette's crown: metres to the side of the window's axis, metres up the barrel's arc. */
const groin = evenly((t) => {
  // Angles crowd toward the crown, where the curve turns level.
  const angle = GROIN_TOP * Math.sin((t * Math.PI) / 2);
  return [groinHalf(angle), R * angle];
}, STEPS);
/** Half the window's edge from the springing up to its crown: metres to the side, height. */
const jamb = WINDOW_SPRING - SPRING;
const edge = evenly((t) => {
  const run = t * (jamb + (WINDOW_HALF * Math.PI) / 2);
  if (run <= jamb) return [WINDOW_HALF, SPRING + run];
  const angle = (run - jamb) / WINDOW_HALF;
  return [WINDOW_HALF * Math.cos(angle), WINDOW_SPRING + WINDOW_HALF * Math.sin(angle)];
}, STEPS);
/** Both halves, from the right foot over the crown to the left one. */
const both = (half: readonly P2[]): P2[] => [...half, ...half.slice(0, -1).reverse().map(([x, y]): P2 => [-x, y])];
const groinLine = both(groin);
const windowLine = both(edge);

/** The rib on a groin: a plaited roll at the groin's edge, a sunk band and a row of beads, 0.36 m in all; its lunette side runs down to the lunette. */
const RIB_WIDTH = 0.36;
const rib = section([[RIB_WIDTH, 0], [RIB_WIDTH, 0.035], [0.3, 0.035], [0.3, 0.012], [0.22, 0.012], [0.22, 0.05], [0, 0.05], [0, -0.14]], { 1: ORNAMENT.beads, 5: ORNAMENT.guilloche }, false);
/** A panel's outer frame, beaded, and the ridge inside it. */
const frame = section([[0.075, 0], [0.075, 0.03], [0, 0.03], [0, 0]], { 1: ORNAMENT.beads }, false);
const ridge = section([[0.055, 0], [0.028, 0.026], [0, 0]], {}, false);

/** The groin's point `k` moved `off` metres outward along the barrel. */
function outside(k: number, off: number): P2 {
  const [a, b, c] = [groin[Math.max(0, k - 1)] ?? [0, 0], groin[k] ?? [0, 0], groin[Math.min(STEPS, k + 1)] ?? [0, 0]];
  const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
  return [b[0] + ((c[1] - a[1]) / l) * off, b[1] - ((c[0] - a[0]) / l) * off];
}

/** The cornice's dentils: their width, their places out from the wall's face and over the cornice's foot, and fifty to a bay, about as #P7 has them. */
const DENTIL = 0.1;
const DENTIL_OUT = [0.14, 0.29] as const;
const DENTIL_UP = [0.66, 0.86] as const;
export const DENTIL_PITCH = BAY / 50;
export function dentil(pen: Pen, x: number, face: number): void {
  pen.box(x - DENTIL / 2, CORNICE_FOOT + DENTIL_UP[0], face + DENTIL_OUT[0], x + DENTIL / 2, CORNICE_FOOT + DENTIL_UP[1], face + DENTIL_OUT[1], 'zY');
}

/** Half the window's opening, at a height over the springing of its arch. */
const reach = (y: number, r: number): number => (y <= 0 ? r : Math.sqrt(Math.max(0, r * r - y * y)));

/** The windows' black paint, dull in #P7 and #77. */
const IRON = tone('#2b302f', 0.7);
/** Their iron: a frame, two heavy mullions, three lights to each third, and bars across every 1.7 m. Origin at the sill's middle, front +Z. */
function windowIron(pen: Pen): void {
  pen.use(IRON);
  const r = WINDOW_HALF;
  const spring = WINDOW_SPRING - SILL;
  const rim = (off: number): P2[] => [[r - off, 0], ...arc(0, spring, r - off, 0, Math.PI, 28), [-r + off, 0]];
  const [outer, inner] = [rim(-0.01), rim(0.1)];
  const front = 0.09;
  const at = (path: readonly P2[], i: number, z: number): P3 => [path[i]?.[0] ?? 0, path[i]?.[1] ?? 0, z];
  pen.skin(outer.length - 1, 1, (i, j) => at(j === 0 ? outer : inner, i, front));
  pen.skin(outer.length - 1, 1, (i, j) => at(inner, i, j === 0 ? front : 0));
  const upright = (x: number, w: number, z: number): void => {
    pen.box(x - w / 2, 0, 0, x + w / 2, spring + reach(Math.abs(x), r) - 0.04, z, 'zyY');
  };
  for (const x of [-1.12, 1.12]) upright(x, 0.1, 0.12);
  for (const x of [-2.54, -1.83, -0.373, 0.373, 1.83, 2.54]) upright(x, 0.04, 0.05);
  for (const y of [1.7, 3.4, 5.1]) {
    const half = reach(y - spring, r) - 0.04;
    pen.box(-half, y - 0.035, 0, half, y + 0.035, 0.08, 'zxX');
  }
  pen.box(-r, 0, 0, r, 0.09, front, 'zxXy');
}

let cache: BufferGeometry | null = null;

export function vaultBay(): BufferGeometry {
  if (cache !== null) return cache;
  const pen = new Pen().use(PLASTER);
  const half = BAY / 2;
  // The parapet from the cornice to the sill and up the piers beside the window, and the window's reveal and sill.
  pen.face([[-half, CORNICE_TOP - 0.05, 0], [half, CORNICE_TOP - 0.05, 0], [half, SILL, 0], [-half, SILL, 0]]);
  for (const s of [1, -1]) {
    const [a, b] = s > 0 ? [WINDOW_HALF, half] : [-half, -WINDOW_HALF];
    pen.face([[a, SILL, 0], [b, SILL, 0], [b, SPRING, 0], [a, SPRING, 0]]);
  }
  pen.face([[-WINDOW_HALF, SILL, 0], [WINDOW_HALF, SILL, 0], [WINDOW_HALF, SILL, -REVEAL], [-WINDOW_HALF, SILL, -REVEAL]]);
  const reveal: P2[] = [[WINDOW_HALF, SILL], ...windowLine, [-WINDOW_HALF, SILL]];
  pen.skin(reveal.length - 1, 1, (i, j): P3 => {
    const [x, y] = reveal[i] ?? [0, 0];
    return [x, y, j === 0 ? 0 : -REVEAL];
  });
  // The lunette: straight lines from the window's edge to the groin, matched by their places along the two curves.
  const across = 2;
  pen.skin(2 * STEPS, across, (i, j): P3 => {
    const [wx, wy] = windowLine[i] ?? [0, 0];
    const [gx, gb] = groinLine[i] ?? [0, 0];
    const t = j / across;
    const [gy, gz] = [SPRING + R * Math.sin(gb / R), R - R * Math.cos(gb / R)];
    return [wx + (gx - wx) * t, wy + (gy - wy) * t, gz * t];
  }, true);
  // The barrel on either side of the groin, out to the bay's edge.
  for (const s of [1, -1]) {
    pen.skin(1, STEPS, (i, j): P3 => {
      const [gx, gb] = groin[j] ?? [0, 0];
      const x = i === (s > 0 ? 0 : 1) ? s * gx : s * half;
      return [x, SPRING + R * Math.sin(gb / R), R - R * Math.cos(gb / R)];
    });
  }
  strip(pen, skin, groinLine, rib);
  // Half of each spandrel's panels, met by the next bay's: the big one with its cut corners, the three-cornered one by the lunette's crown, the pier's.
  const off = RIB_WIDTH + 0.14;
  const top = PANEL_TOP;
  const side = [6, 8, 10, 12].map((k) => outside(k, off));
  const big: P2[] = [[half, 1.3], [side[0]?.[0] ?? 0, 1.3], ...side, [2.62, top - 0.58], [3.22, top], [half, top]];
  const small: P2[] = [[2.1, top], [2.96, top], [2.4, top - 0.52]];
  const pier: P2[] = [[half, 0.16], [4.12, 0.16], [4.12, 1.05], [half, 1.05]];
  for (const s of [1, -1]) {
    const turned = (path: readonly P2[]): P2[] => (s > 0 ? [...path] : path.map(([x, y]): P2 => [-x, y]).reverse());
    strip(pen, skin, divided(turned(big), 0.6), frame);
    strip(pen, skin, divided(turned(inner(big, 0.17)), 0.6), ridge);
    strip(pen, skin, divided(turned(small), 0.6, true), ridge, true);
    strip(pen, skin, divided(turned(pier), 0.6), frame);
  }
  // The wall under the cornice stands before the one over it.
  for (const x of middles(-half, half, 50)) dentil(pen, x, UPPER_HALF - WALL_HALF);
  pen.with(new Matrix4().makeTranslation(0, SILL, -REVEAL), () => { windowIron(pen); });
  cache = pen.stone();
  return cache;
}

/** An open path moved `by` metres to the right of its travel, its ends kept on their line: the inner edge of a half panel that runs clockwise. */
function inner(path: readonly P2[], by: number): P2[] {
  return path.map((p, k): P2 => {
    const before = path[k - 1], after = path[k + 1];
    const turn = (a: P2, b: P2): P2 => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
    };
    const r1 = before === undefined ? null : turn(before, p);
    const r2 = after === undefined ? null : turn(p, after);
    const r: P2 = r1 === null || r2 === null ? r1 ?? r2 ?? [0, 0] : [(r1[0] + r2[0]) / (1 + r1[0] * r2[0] + r1[1] * r2[1]), (r1[1] + r2[1]) / (1 + r1[0] * r2[0] + r1[1] * r2[1])];
    return [p[0] + r[0] * by, p[1] + r[1] * by];
  });
}
