/**
 * The banners in the three arches of the front (exterior-images.md #1): a painting over each side arch's window, hung from the lunette's sill to 0.6 m above
 * the railing, and the red one over the doors. Each is a closed thin cloth with a bar in a pocket along its head and foot, laced up both sides to a steel rail
 * that brackets hold off the arch's jambs. Sizes and heights measured in Schneider 2019, the lacing and the rails after PerpetualTraveler 2022 (#8).
 */
import * as THREE from 'three';

import type { StepDef } from '../../build/types.js';
import { MeshBuilder } from '../lib/index.js';
import { tubeInto } from '../lib/organic.js';
import { palette } from '../palette.js';
import { DOOR_CORNICE_Z } from './arch-parts.js';
import { bannerCloth, CENTRE_CLOTH, EYELET, SIDE_CLOTH } from './banner-print.js';
import { ARCH_CLEAR_X, BAY_X, SCREEN_ENTABLATURE_TOP_Y } from './dims.js';

interface Hanging {
  /** The arch's centre. */
  readonly x: number;
  /** The cloth's foot. Both heads hang at Y 12.42, under the sill's moulding. */
  readonly y: number;
  readonly w: number;
  readonly h: number;
  /** Plane of the cloth at its foot and head: clear of the sill (Z −0.80), and the red one's foot before the edge of the doors' cornice (arch-parts.ts). */
  readonly foot: number;
  readonly head: number;
  /** How far the middle bellies out, metres; an estimate for a still day. */
  readonly belly: number;
  readonly lacing: number;
  readonly columns: number;
  readonly rows: number;
}

const HEAD_Y = 12.42;
const side = { y: HEAD_Y - SIDE_CLOTH.h, ...SIDE_CLOTH, foot: -0.62, head: -0.7, belly: 0.1, lacing: EYELET.side, columns: 16, rows: 18 };
export const HANGINGS: readonly [Hanging, Hanging, Hanging] = [
  { x: BAY_X[1], y: HEAD_Y - CENTRE_CLOTH.h, ...CENTRE_CLOTH, foot: DOOR_CORNICE_Z + 0.045, head: -0.7, belly: 0.045, lacing: EYELET.centre, columns: 18, rows: 8 },
  { x: BAY_X[0], ...side },
  { x: BAY_X[2], ...side },
];

/** Radius of the pocket round each bar, half the cloth's thickness, and the bars' own radius. */
const POCKET = 0.03;
const HALF_CLOTH = 0.003;
const BAR = 0.021;
/** The rails stand this far off the arch's jambs. */
const RAIL_X = ARCH_CLEAR_X - 0.045;
const RAIL = 0.014;
/** Dark steel plates stand behind the gaps at the cloths' sides (Schneider 2019: the gaps are black), clear of the sill and the doors' cornice. */
const PLATE_Z = -0.775;

/** The cloth's middle surface at (s, t), each 0..1 from its lower left, in the arch's frame. */
function hang(c: Hanging, s: number, t: number): THREE.Vector3 {
  const a = 2 * s - 1;
  // The bars give a little under the pull of the lacing, and the sides draw in between the head and the foot.
  const sag = 0.02 * (1 - a * a) * (t - 0.35);
  const draw = 0.022 * Math.sin(Math.PI * t) * a;
  const belly = c.belly * Math.cos((Math.PI * a) / 2) * Math.sin(Math.PI * Math.pow(t, 0.85));
  return new THREE.Vector3((a * c.w) / 2 - draw, c.y + t * c.h - sag, c.foot + (c.head - c.foot) * t + belly);
}

/** Heights of the rows: close together round the two pockets, then even. */
function rowsOf(c: Hanging): number[] {
  const pocket = [0, 0.18, 0.55, 1, 1.45, 1.82, 2.15].map((k) => (k * POCKET) / c.h);
  const first = pocket.at(-1) ?? 0;
  const middle = Array.from({ length: c.rows - 1 }, (_, i) => first + ((1 - 2 * first) * (i + 1)) / c.rows);
  return [...pocket, ...middle, ...pocket.map((t) => 1 - t).reverse()];
}

/** Half the cloth's thickness at height t: it swells round the bars. */
function halfThickness(c: Hanging, t: number): number {
  const d = Math.min(t, 1 - t) * c.h - POCKET;
  return Math.max(HALF_CLOTH, Math.sqrt(Math.max(0, POCKET * POCKET - d * d)));
}

/** Every `step`-th of `n` + 1 places, with the first and the last. */
const every = (n: number, step: number): number[] => [...Array.from({ length: Math.ceil(n / step) }, (_, i) => i * step), n];

/**
 * The three cloths as one closed geometry each, in one mesh. Their uv says which cloth and where on it (banner-print.ts `read`). The back glows dimly in the
 * windows behind it or lies against stone, so it has a facet for six or more of the face's. The cloth bellies outward, so those lie behind the face everywhere.
 */
function cloths(): THREE.BufferGeometry {
  const b = new MeshBuilder();
  HANGINGS.forEach((c, k) => {
    const ts = rowsOf(c);
    const [right, top] = [c.columns, ts.length - 1];
    const at = (back: 0 | 1, j: number, i: number): THREE.Vector3 => {
      const [s, t] = [i / right, ts[j] ?? 0];
      const p = hang(c, s, t);
      p.x += c.x;
      p.z += (back === 0 ? 1 : -1) * halfThickness(c, t);
      return p;
    };
    const uv = (back: 0 | 1, j: number, i: number): [number, number] => [2 * k + i / right, (ts[j] ?? 0) + 2 * back];
    // Behind: the pocket's two edges and its middle at each end, and every third row and second or third column between.
    const pocket = 6;
    const rowsBehind = [0, pocket / 2, ...every(top - 2 * pocket, 3).map((j) => j + pocket), top - pocket / 2, top];
    const columnsBehind = every(right, right > 16 ? 3 : 2);
    const all = (n: number): number[] => every(n, 1);
    for (const [back, js, is] of [[0, all(top), all(right)], [1, rowsBehind, columnsBehind]] as const) {
      const grid = new MeshBuilder();
      grid.grid(js.map((j) => is.map((i) => at(back, j, i))), { flip: back === 1 });
      const g = grid.build();
      const read = g.getAttribute('uv');
      js.forEach((j, r) => { is.forEach((i, q) => { read.setXY(r * is.length + q, ...uv(back, j, i)); }); });
      b.append(g);
    }
    // The four thin edges close it, each a strip between the face's many places and the back's few, wound to face out: foot, right side, head, left side.
    const n = new THREE.Vector3(), over = new THREE.Vector3(), along = new THREE.Vector3();
    const edge = (places: readonly number[], behind: readonly number[], place: (q: number) => readonly [j: number, i: number]): void => {
      for (let q = 0; q + 1 < behind.length; q++) {
        const [from = 0, to = 0] = [behind[q], behind[q + 1]];
        const span = places.filter((p) => (p - from) * (p - to) <= 0);
        const [r, e] = [at(1, ...place(from)), at(1, ...place(to))];
        const face = span.map((p) => at(0, ...place(p)));
        n.crossVectors(over.subVectors(r, face[0] ?? r), along.subVectors(e, r)).normalize();
        const [u0, v0] = uv(0, ...place(from));
        const [u1, v1] = uv(0, ...place(to));
        const [low, high] = [b.vertexAt(r, n, u0, v0), b.vertexAt(e, n, u1, v1)];
        const lip = face.map((p, m) => b.vertexAt(p, n, ...uv(0, ...place(span[m] ?? from))));
        for (let m = 0; m + 1 < lip.length; m++) b.triangle(lip[m + 1] ?? 0, lip[m] ?? 0, low);
        b.triangle(low, high, lip.at(-1) ?? 0);
      }
    };
    const turned = (list: readonly number[]): number[] => [...list].reverse();
    edge(all(right), columnsBehind, (i) => [0, i]);
    edge(all(top), rowsBehind, (j) => [j, right]);
    edge(turned(all(right)), turned(columnsBehind), (i) => [top, i]);
    edge(turned(all(top)), turned(rowsBehind), (j) => [j, 0]);
  });
  return b.build();
}

/** Rails, their brackets on the jambs, a plate behind each edge, the ends of the bars and the cord laced through every eyelet: one geometry for the three. */
function fittings(): THREE.BufferGeometry {
  const b = new MeshBuilder();
  const jamb = ARCH_CLEAR_X;
  for (const c of HANGINGS) {
    const z = (y: number): number => c.foot + ((c.head - c.foot) * (y - c.y)) / c.h;
    for (const s of [-1, 1]) {
      const at = (x: number, y: number, dz = 0): THREE.Vector3 => new THREE.Vector3(c.x + s * x, y, z(y) + dz);
      tubeInto(b, [at(RAIL_X, c.y - 0.05), at(RAIL_X, c.y + c.h + 0.05)], [RAIL, RAIL], 6);
      const [near, far] = [c.x + s * (c.w / 2 - 0.12), c.x + s * (jamb - 0.004)];
      b.box([Math.min(near, far), c.h > 3 ? c.y + 0.05 : SCREEN_ENTABLATURE_TOP_Y + 0.005, PLATE_Z - 0.01], [Math.max(near, far), c.y + c.h - 0.02, PLATE_Z]);
      const brackets = c.h > 3 ? [0.02, 0.34, 0.67, 0.98] : [0.13, 0.94];
      for (const t of brackets) {
        const y = c.y + t * c.h, x0 = c.x + s * jamb, x1 = c.x + s * RAIL_X;
        b.box([Math.min(x0, x0 - s * 0.012), y - 0.07, z(y) - 0.045], [Math.max(x0, x0 - s * 0.012), y + 0.07, z(y) + 0.045]);
        b.box([Math.min(x0 - s * 0.012, x1), y - 0.012, z(y) - 0.012], [Math.max(x0 - s * 0.012, x1), y + 0.012, z(y) + 0.012]);
      }
      for (const y of [c.y + POCKET, c.y + c.h - POCKET]) tubeInto(b, [at(c.w / 2 - 0.04, y), at(RAIL_X + 0.035, y)], [BAR, BAR], 8);
      const cord: THREE.Vector3[] = [];
      const count = Math.round(c.h / c.lacing);
      for (let i = 0; i < count; i++) {
        const p = hang(c, s < 0 ? EYELET.inset / c.w : 1 - EYELET.inset / c.w, (i + 0.5) / count);
        cord.push(new THREE.Vector3(c.x + p.x, p.y, p.z + HALF_CLOTH + 0.004));
        if (i + 1 < count) cord.push(at(RAIL_X + 0.018, c.y + (i + 1) * c.lacing, i % 2 === 0 ? 0.012 : -0.012));
      }
      tubeInto(b, cord, [0.0055], 4);
    }
  }
  return b.build();
}

let made: { readonly cloth: THREE.BufferGeometry; readonly fittings: THREE.BufferGeometry } | undefined;

/** Chapter `koch-plaza-2014`: the present-day banners, dated by the photograph they are measured in. */
export const frontBanners2019Steps: readonly StepDef[] = [
  {
    id: 'hunt-banners',
    chapter: 'koch-plaza-2014',
    year: '2019',
    title: 'Hang the banners in the three arches',
    detail: 'A red banner lettered THE MET hangs over the doors, and two paintings from the galleries, enlarged on cloth, fill the arches on either side, laced to rails on the jambs.',
    build(kit) {
      made ??= { cloth: cloths(), fittings: fittings() };
      kit.add(made.cloth, bannerCloth, new THREE.Matrix4());
      kit.add(made.fittings, palette.metalDark, new THREE.Matrix4());
    },
  },
];
