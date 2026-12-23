/**
 * The Medieval Sculpture Hall's side walls and vault (docs/research/interior-images.md #72 and #P8; sizes in ./medieval-dims.ts): cream plaster over
 * slightly pointed arches in warm grey stone, on square piers with a shaft in each corner; over a string course a clerestory of tall round-headed windows
 * in splayed reveals between shallow pilasters; and a white barrel vault that comes down on the pilasters' corbels between a cross vault to each window.
 * A pier is drawn once, and one bay of a side wall once, for the twelve that stand.
 */
import { drawn, section, tone } from '../mmw/armor-mesh.js';
import type { P2, P3, Pen } from '../mmw/armor-mesh.js';
import { ORNAMENT } from '../mmw/armor-relief.js';
import type { BufferGeometry } from 'three';

import { HALL_NAVE_WALL, L2, L1, SLAB } from './constants.js';
import { ARCADE, barrel, barrelAt, CORBEL, FACE, HALF, LUNETTE, PIER_HALF, PILASTER, SILL, STRING, WINDOW, WINDOW_ARC } from './medieval-dims.js';

export const PLASTER = tone('#dcd4c2');
const VAULT = tone('#e8e1ce');
/** The arches, strings, corbels and door cases read about 0.6 of the plaster beside them in #72. */
export const STONE = tone('#aca089');
const PIER = tone('#b6aa93');
const DEEP = -HALL_NAVE_WALL;

/**
 * A patch of (nu + 1) by (nv + 1) points with the normals given, its triangles wound to face them. `uv` places a point in its ornament
 * (../mmw/armor-relief.ts).
 */
export function patch(pen: Pen, nu: number, nv: number, at: (i: number, j: number) => P3, facing: (i: number, j: number) => P3, uv?: (i: number, j: number) => P2): void {
  const base = pen.vertices;
  const points: P3[] = [];
  for (let j = 0; j <= nv; j += 1) {
    for (let i = 0; i <= nu; i += 1) {
      const p = at(i, j), n = facing(i, j), place = uv?.(i, j);
      points.push(p);
      pen.vertex(p[0], p[1], p[2], n[0], n[1], n[2], place?.[0], place?.[1]);
    }
  }
  const tri = (a: number, b: number, c: number, n: P3): void => {
    const p = points[a], q = points[b], r = points[c];
    if (p === undefined || q === undefined || r === undefined) return;
    const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    if (cx * cx + cy * cy + cz * cz < 1e-14) return;
    if (cx * n[0] + cy * n[1] + cz * n[2] > 0) pen.tri(base + a, base + b, base + c);
    else pen.tri(base + a, base + c, base + b);
  };
  for (let j = 0; j < nv; j += 1) {
    for (let i = 0; i < nu; i += 1) {
      const a = j * (nu + 1) + i;
      const n = facing(i, j);
      tri(a, a + 1, a + nu + 2, n);
      tri(a, a + nu + 2, a + nu + 1, n);
    }
  }
}

/** A band's section round an arch: how far out from the intrados and how far off the wall's face each point stands, and what the edge after it shows. */
export type Band = readonly (readonly [out: number, off: number, ornament?: number])[];

/**
 * Sweeps `band` round an arch of `half` its clear span, springing at `spring` and rising `rise` (its half span for a round one), `halves` steps a side; where
 * the band would pass `limit` off the middle it is cut upright. The band's points run from the outer edge in, under the arch and out on its back.
 */
export function archBand(pen: Pen, arch: { half: number; spring: number; rise: number }, band: Band, halves: number, limit = Infinity, blocks = 6.5): void {
  const { half, spring, rise } = arch;
  const r0 = (half * half + rise * rise) / (2 * half);
  const c = r0 - half;
  // The arch's steps at each point of the section, which the edges either side of it share: where each stands and the way out from the arch there.
  const lines = band.map(([out]) => {
    const r = r0 + out;
    const last = Math.acos(c / r);
    return Array.from({ length: 2 * halves + 1 }, (_, i) => {
      const side = i <= halves ? 1 : -1;
      const turn = (last * (i <= halves ? i : 2 * halves - i)) / halves;
      const cos = Math.cos(turn), sin = Math.sin(turn);
      return { x: side * Math.min(limit, r * cos - c), y: spring + r * sin, cos: side * cos, sin };
    });
  });
  for (let e = 0; e + 1 < band.length; e += 1) {
    const a = band[e], b = band[e + 1], low = lines[e], high = lines[e + 1];
    if (a === undefined || b === undefined || low === undefined || high === undefined) continue;
    const dw = b[0] - a[0], dz = b[1] - a[1];
    const l = Math.hypot(dw, dz) || 1;
    const nr = dz / l, nz = -dw / l;
    const kind = a[2] ?? 0;
    const width = r0 / l;
    patch(pen, 2 * halves, 1, (i, j) => {
      const p = (j === 0 ? low : high)[i];
      return [p?.x ?? 0, p?.y ?? 0, j === 0 ? a[1] : b[1]];
    }, (i, j) => {
      const p = (j === 0 ? low : high)[i];
      return [(p?.cos ?? 0) * nr, (p?.sin ?? 0) * nr, nz];
    }, kind === 0 ? undefined : (i, j) => [kind === ORNAMENT.blocks ? (blocks * i) / halves : (width * i * 1.3) / halves, 2 * kind + j]);
  }
}

/** The outer line of `archBand`'s band `out` from the intrados, from the right springing over to the left. */
export function archLine(arch: { half: number; spring: number; rise: number }, out: number, halves: number, limit = Infinity): P2[] {
  const { half, spring, rise } = arch;
  const r = (half * half + rise * rise) / (2 * half) + out;
  const c = r - out - half;
  const last = Math.acos(c / r);
  const right = Array.from({ length: halves + 1 }, (_, k): P2 => [Math.min(limit, r * Math.cos((last * k) / halves) - c), spring + r * Math.sin((last * k) / halves)]);
  return [...right, ...right.slice(0, -1).reverse().map(([x, y]): P2 => [-x, y])];
}

/** Fills the wall from a line (from right to left) up to the level `top`, facing the nave (`side` 1) or away. */
export function wallOver(pen: Pen, line: readonly P2[], top: number, z: number, side: 1 | -1): void {
  patch(pen, line.length - 1, 1, (i, j) => [line[i]?.[0] ?? 0, j === 0 ? line[i]?.[1] ?? 0 : top, z], () => [0, 0, side]);
}

/** An upright wall round `loop` (x, z), its faces away from the loop's own middle `from`; the uv runs along it in metres for the stone's courses. */
function upright(pen: Pen, loop: readonly P2[], y0: number, y1: number, from: P2, kind: number): void {
  let run = 0;
  loop.forEach((a, k) => {
    const b = loop[(k + 1) % loop.length] ?? a;
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let [nx, nz] = [(b[1] - a[1]) / length, (a[0] - b[0]) / length];
    if (nx * ((a[0] + b[0]) / 2 - from[0]) + nz * ((a[1] + b[1]) / 2 - from[1]) < 0) [nx, nz] = [-nx, -nz];
    const start = run;
    patch(pen, 1, 1, (i, j) => [i === 0 ? a[0] : b[0], j === 0 ? y0 : y1, i === 0 ? a[1] : b[1]], () => [nx, 0, nz], (i, j) => [start + i * length, kind > 0 ? 2 * kind + j : 0]);
    run += length;
  });
}

/** A moulding round a pier, travelled so that it stands out. */
const round = (x: number, z0: number, z1: number): P2[] => [[-x, z1], [x, z1], [x, z0], [-x, z0]];
const IMPOST = section([[0, 2.9], [0.035, 2.93], [0.035, 2.97], [0.12, 3.06], [0.12, 3.15], [0, 3.15]], {}, false);
const FOOT = section([[0.07, 0], [0.07, 0.15], [0.02, 0.2], [0, 0.26]], {}, false);

/** A pier in the bay's frame: its middle on the pier line, its nave face with the arches' stone, a shaft in each corner under a wedge of a capital. */
export const pier = (): BufferGeometry => drawn('hall-pier', (pen) => {
  const [x, zn, za, n] = [PIER_HALF, 0.02, DEEP - 0.02, 0.11];
  const loop: P2[] = [
    [-x + n, zn], [x - n, zn], [x - n, zn - n], [x, zn - n], [x, za + n], [x - n, za + n], [x - n, za], [-x + n, za], [-x + n, za + n], [-x, za + n], [-x, zn - n], [-x + n, zn - n],
  ];
  pen.use(PIER);
  upright(pen, loop, 0, ARCADE.spring, [0, DEEP / 2], ORNAMENT.courses);
  pen.use(STONE);
  pen.run(round(x, za, zn), 0, IMPOST, true);
  pen.run(round(x, za, zn), 0, FOOT, true);
  patch(pen, 1, 1, (i, j) => [(2 * i - 1) * (x + 0.12), ARCADE.spring, j === 0 ? zn + 0.12 : za - 0.12], () => [0, 1, 0]);
  for (const sx of [-1, 1]) {
    for (const [z, sz] of [[zn, -1], [za, 1]] as const) {
      const [cx, cz, r] = [sx * (x - n / 2), z + (sz * n) / 2, 0.052];
      patch(pen, 6, 2, (i, j) => {
        const a = (Math.PI * i) / 3;
        const out = j === 2 ? r + 0.045 : r;
        return [cx + out * Math.cos(a), j === 0 ? 0.2 : j === 1 ? 2.72 : 2.92, cz + out * Math.sin(a)];
      }, (i) => [Math.cos((Math.PI * i) / 3), 0, Math.sin((Math.PI * i) / 3)]);
    }
  }
});

const NAVE_BAND: Band = [
  [ARCADE.band, 0], [ARCADE.band, 0.05], [0.7, 0.05], [0.675, 0.02, ORNAMENT.blocks], [0.3, 0.02], [0.3, -0.02, ORNAMENT.roll], [0.18, -0.02], [0.18, -0.05, ORNAMENT.roll], [0.07, -0.05], [0, -0.12, ORNAMENT.blocks],
  [0, DEEP + 0.08], [0.08, DEEP - 0.02], [0.45, DEEP - 0.02], [0.45, DEEP],
];
const STRING_COURSE = section([[0, STRING[0]], [0.04, STRING[0] + 0.03], [0.04, STRING[0] + 0.08], [0.13, STRING[0] + 0.19], [0.13, STRING[1] - 0.03], [0.1, STRING[1]], [0, STRING[1]]], {}, false);

/** One arch of the arcade and the wall over it, to the top of the string course, with its back to the aisle. */
export const arcadeBay = (): BufferGeometry => drawn('hall-arcade', (pen) => {
  const steps = 8;
  pen.use(STONE);
  archBand(pen, ARCADE, NAVE_BAND, steps, HALF, 5.5);
  pen.run([[-HALF, 0], [HALF, 0]], 0, STRING_COURSE);
  pen.use(PLASTER);
  wallOver(pen, archLine(ARCADE, ARCADE.band, steps, HALF), STRING[0], 0, 1);
  // The aisle's side of the wall, to its ceiling under the second floor.
  wallOver(pen, archLine(ARCADE, 0.45, steps, HALF), L2 - SLAB - L1, DEEP, -1);
  const low: P2[] = [[HALF, ARCADE.spring], [ARCADE.half + 0.45, ARCADE.spring]];
  for (const s of [1, -1]) wallOver(pen, low.map(([x, y]): P2 => [s * x, y]), L2 - SLAB - L1, DEEP, -1);
});

const flat = (pen: Pen, x0: number, x1: number, y0: number, y1: number, z: number): void => {
  patch(pen, 1, 1, (i, j) => [i === 0 ? x0 : x1, j === 0 ? y0 : y1, z], () => [0, 0, 1]);
};
const SILL_STRING = section([[0, SILL[0]], [0.05, SILL[0] + 0.05], [0.05, SILL[0] + 0.1], [0.12, SILL[0] + 0.17], [0.12, SILL[1] - 0.04], [0.02, SILL[1]], [0, SILL[1]]], {}, false);
const CORBEL_STONE = section([[0, CORBEL[0]], [0.05, CORBEL[0] + 0.04], [0.09, CORBEL[0] + 0.16], [0.2, CORBEL[0] + 0.28], [0.2, CORBEL[1]], [0, CORBEL[1]]], {}, false);

/** One bay from the string course to the vault's crown: the window's wall, half a pilaster and its corbel at each end, the cross vault and its share of the barrel. */
export const clerestoryBay = (): BufferGeometry => drawn('hall-clerestory', (pen) => {
  const [edge, proud] = [LUNETTE, PILASTER.proud];
  pen.use(PLASTER);
  flat(pen, -edge, edge, STRING[1], SILL[0], 0);
  for (const s of [-1, 1]) {
    flat(pen, Math.min(s * edge, s * HALF), Math.max(s * edge, s * HALF), STRING[1], CORBEL[1], proud);
    patch(pen, 1, 1, (i, j) => [s * edge, j === 0 ? STRING[1] : CORBEL[1], i * proud], () => [-s, 0, 0]);
    flat(pen, Math.min(s * edge, s * WINDOW.reveal), Math.max(s * edge, s * WINDOW.reveal), SILL[1], WINDOW.y, 0);
    // The reveal's jambs, splayed.
    const [w, d] = [WINDOW.reveal - WINDOW.glass, WINDOW.deep];
    const l = Math.hypot(w, d);
    patch(pen, 1, 1, (i, j) => [s * (i === 0 ? WINDOW.reveal : WINDOW.glass), j === 0 ? SILL[1] : WINDOW.y, i === 0 ? 0 : -d], () => [(-s * d) / l, 0, w / l]);
  }
  const turn = (i: number, of: number): { c: number; s: number } => ({ c: Math.cos((Math.PI * i) / of), s: Math.sin((Math.PI * i) / of) });
  const arc = WINDOW_ARC;
  const [w, d] = [WINDOW.reveal - WINDOW.glass, WINDOW.deep];
  const l = Math.hypot(w, d);
  patch(pen, arc, 1, (i, j) => { const { c, s } = turn(i, arc); const r = j === 0 ? WINDOW.reveal : WINDOW.glass; return [r * c, WINDOW.y + r * s, j === 0 ? 0 : -d]; }, (i) => { const { c, s } = turn(i, arc); return [(-c * d) / l, (-s * d) / l, w / l]; });
  patch(pen, arc, 1, (i, j) => { const { c, s } = turn(i, arc); const r = j === 0 ? WINDOW.reveal : edge; return [r * c, WINDOW.y + r * s, 0]; }, () => [0, 0, 1]);
  patch(pen, 1, 1, (i, j) => [(2 * i - 1) * (j === 0 ? WINDOW.reveal : WINDOW.glass), SILL[1] + 0.06 * j, j === 0 ? 0 : -d], () => [0, 0.99, 0.13]);
  // The cross vault, a half cylinder on the window's own middle, from the wall to where it meets the barrel.
  pen.use(VAULT);
  const feet = [CORBEL[1], (CORBEL[1] + WINDOW.y) / 2];
  const rim: { x: number; y: number; nx: number; ny: number }[] = [
    ...feet.map((y) => ({ x: edge, y, nx: -1, ny: 0 })),
    ...Array.from({ length: arc + 1 }, (_, i) => { const { c, s } = turn(i, arc); return { x: edge * c, y: WINDOW.y + edge * s, nx: -c, ny: -s }; }),
    ...[...feet].reverse().map((y) => ({ x: -edge, y, nx: 1, ny: 0 })),
  ];
  const last = rim.length - 1;
  const off = (y: number): number => FACE - barrel(barrelAt(y)).x;
  patch(pen, last, 1, (i, j) => { const p = rim[i] ?? rim[0]; return [p?.x ?? 0, p?.y ?? 0, j === 0 ? off(p?.y ?? 0) : 0]; }, (i) => [rim[i]?.nx ?? 0, rim[i]?.ny ?? -1, 0]);
  // The barrel outside that rim: whole rows over the cross vault, strips from the rim to the bay's edges beside it, so that the mesh creases along the
  // barrel's length alone; a crease across it shows as a dark line.
  const tip = barrelAt(WINDOW.y + edge);
  const rows = 12;
  const facing = (a: number): P3 => { const { nx, ny } = barrel(a); return [0, ny, -nx]; };
  const under = (x: number, a: number): P3 => { const b = barrel(a); return [x, b.y, FACE - b.x]; };
  patch(pen, 1, rows, (i, j) => under((2 * i - 1) * HALF, (tip * j) / rows), (_, j) => facing((tip * j) / rows));
  for (const s of [-1, 1]) {
    const beside = rim.filter(({ x }) => x * s > -1e-9);
    const rimAt = (j: number): { x: number; y: number } => beside[j] ?? { x: 0, y: CORBEL[1] };
    patch(pen, 1, beside.length - 1, (i, j) => under(i === 0 ? rimAt(j).x : s * HALF, barrelAt(rimAt(j).y)), (_, j) => facing(barrelAt(rimAt(j).y)));
  }
  pen.use(STONE);
  pen.run([[-edge, 0], [edge, 0]], 0, SILL_STRING);
  for (const s of [-1, 1]) {
    // Half a corbel, its return to the wall at the pilaster's edge.
    const path: P2[] = [[HALF, proud], [edge, proud], [edge, 0]];
    pen.run(s < 0 ? path.map(([x, z]): P2 => [-x, z]) : [...path].reverse(), 0, CORBEL_STONE);
    patch(pen, 1, 1, (i, j) => [s * (i === 0 ? edge - 0.2 : HALF), CORBEL[1], j === 0 ? proud + 0.2 : 0], () => [0, 1, 0]);
  }
});
