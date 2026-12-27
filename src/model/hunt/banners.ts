/**
 * The banners in the three arches of the front (exterior-images.md #1): a painting over each side arch's window, hung from the lunette's sill to 0.6 m above
 * the railing, and the red one over the doors. Each is one thin closed cloth stretched sideways by black elastic cords from its eyelets to a thin steel pole up
 * either jamb (the poles are ./arch-parts.ts's), so its sides draw in between the cords while its head and foot hang free.
 * Evidence: Schneider 2019 for sizes and heights. PerpetualTraveler 2022 (exterior-images.md #4) shows the red one's eight cords a side, doubled at the corners,
 * and its head without a bar. Epicgenius 2023 (exterior-images.md #11) shows the seventeen of a side arch's and its free foot.
 */
import * as THREE from 'three';

import type { StepDef } from '../../build/types.js';
import { MeshBuilder } from '../lib/index.js';
import { tubeInto } from '../lib/organic.js';
import { hunt } from './materials.js';
import { BANNER_POLE, DOOR_CORNICE_Z } from './arch-parts.js';
import { bannerCloth, CENTRE_CLOTH, EYELET, SIDE_CLOTH } from './banner-print.js';
import { BAY_X } from './dims.js';

interface Hanging {
  /** The arch's centre. */
  readonly x: number;
  /** The cloth's foot. Both heads hang at Y 12.42, under the sill's moulding. */
  readonly y: number;
  readonly w: number;
  readonly h: number;
  /** Plane of the cloth at its foot and head: clear of the sill (Z −0.80), the red one's foot and a painting's sides before the edge of the screen's cornice (arch-parts.ts). */
  readonly foot: number;
  readonly head: number;
  /** How far the middle bellies out, metres; an estimate for a still day. */
  readonly belly: number;
  /** Spaces between the cords up each side. */
  readonly spaces: number;
  /** How far the head sags in the middle, and the foot hangs lower between its ties, metres. */
  readonly sag: number;
  readonly dip: number;
}

const HEAD_Y = 12.42;
const side = { y: HEAD_Y - SIDE_CLOTH.h, ...SIDE_CLOTH, foot: -0.46, head: -0.6, belly: 0.1, spaces: 16, sag: 0.03, dip: 0.014 };
export const HANGINGS: readonly [Hanging, Hanging, Hanging] = [
  { x: BAY_X[1], y: HEAD_Y - CENTRE_CLOTH.h, ...CENTRE_CLOTH, foot: DOOR_CORNICE_Z + 0.045, head: -0.7, belly: 0.045, spaces: 7, sag: 0.035, dip: 0.008 },
  { x: BAY_X[0], ...side },
  { x: BAY_X[2], ...side },
];

const HALF_CLOTH = 0.003;
/** How far a side draws in between two cords. */
const SCALLOP = 0.014;
/** Places across the cloth, closer toward its sides, and how many of them the back keeps. */
const ACROSS = [0, 0.025, 0.1, 0.22, 0.36, 0.5, 0.64, 0.78, 0.9, 0.975, 1] as const;
const BEHIND = [0, 1, 3, 5, 7, 9, 10] as const;

/** The cloth's middle surface at (s, t), each 0..1 from its lower left, in the arch's frame. */
function hang(c: Hanging, s: number, t: number): THREE.Vector3 {
  const a = 2 * s - 1;
  const loose = 0.5 - 0.5 * Math.cos(2 * Math.PI * c.spaces * t);
  const sag = c.sag * (1 - a * a) * t ** 3 + c.dip * Math.sin(3 * Math.PI * s) ** 2 * (1 - t) ** 6;
  const draw = 0.016 * Math.sin(Math.PI * t) * a + SCALLOP * loose * Math.sign(a) * Math.abs(a) ** 24;
  const belly = c.belly * Math.cos((Math.PI * a) / 2) * Math.sin(Math.PI * Math.pow(t, 0.85));
  return new THREE.Vector3((a * c.w) / 2 - draw, c.y + t * c.h - sag, c.foot + (c.head - c.foot) * t + belly);
}

/**
 * The three cloths as one closed geometry each, in one mesh. Their uv says which cloth and where on it (banner-print.ts `read`). A row of points stands at every
 * cord and half way between. The back glows dimly in the windows behind it or lies against stone, so it has fewer; the cloth bellies outward, so it lies
 * behind the face everywhere.
 */
function cloths(): THREE.BufferGeometry {
  const b = new MeshBuilder();
  HANGINGS.forEach((c, k) => {
    const top = 2 * c.spaces, right = ACROSS.length - 1;
    const at = (back: 0 | 1, j: number, i: number): THREE.Vector3 => {
      const p = hang(c, ACROSS[i] ?? 0, j / top);
      p.x += c.x;
      p.z += (back === 0 ? 1 : -1) * HALF_CLOTH;
      return p;
    };
    const uv = (back: 0 | 1, j: number, i: number): [number, number] => [2 * k + (ACROSS[i] ?? 0), j / top + 2 * back];
    const rows = Array.from({ length: top + 1 }, (_, j) => j);
    const columns = ACROSS.map((_, i) => i);
    for (const [back, is] of [[0, columns], [1, BEHIND]] as const) {
      const grid = new MeshBuilder();
      grid.grid(rows.map((j) => is.map((i) => at(back, j, i))), { flip: back === 1 });
      const g = grid.build();
      const read = g.getAttribute('uv');
      rows.forEach((j) => { is.forEach((i, q) => { read.setXY(j * is.length + q, ...uv(back, j, i)); }); });
      b.append(g);
    }
    // The four thin edges close it, each a strip between the face's places and the back's, wound to face out: foot, right side, head, left side.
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
    edge(columns, BEHIND, (i) => [0, i]);
    edge(rows, rows, (j) => [j, right]);
    edge(turned(columns), turned(BEHIND), (i) => [top, i]);
    edge(turned(rows), turned(rows), (j) => [j, 0]);
  });
  return b.build();
}

/** The cords: from every eyelet to the pole, each hooked a little lower or higher than the last, and a second one at each corner that pulls it up or down as well. */
function cords(): THREE.BufferGeometry {
  const b = new MeshBuilder();
  for (const c of HANGINGS) {
    for (const s of [-1, 1]) {
      const cord = (t: number, rise: number, r: number): void => {
        const eye = hang(c, s < 0 ? EYELET.inset / c.w : 1 - EYELET.inset / c.w, t);
        const from = new THREE.Vector3(c.x + eye.x, eye.y, eye.z + HALF_CLOTH + 0.002);
        const to = new THREE.Vector3(c.x + s * BANNER_POLE.x, eye.y + rise, BANNER_POLE.z);
        tubeInto(b, [from, to], [r, r], 3);
      };
      for (let i = 0; i <= c.spaces; i++) {
        // Their hooks slide on the pole.
        const t = Math.min(1 - EYELET.inset / c.h, Math.max(EYELET.inset / c.h, i / c.spaces));
        cord(t, 0.03 * Math.sin(7.3 * i + 2 * s + c.x), 0.0055);
      }
      cord(1 - EYELET.inset / c.h, 0.1, 0.007);
      cord(EYELET.inset / c.h, -0.09, 0.007);
    }
  }
  return b.build();
}

let made: { readonly cloth: THREE.BufferGeometry; readonly cords: THREE.BufferGeometry } | undefined;

/** Chapter `koch-plaza-2014`: the present-day banners, dated by the photograph they are measured in. */
export const frontBanners2019Steps: readonly StepDef[] = [
  {
    id: 'hunt-banners',
    chapter: 'koch-plaza-2014',
    year: '2019',
    title: 'Hang the banners in the three arches',
    detail: 'A red banner lettered THE MET hangs over the doors, and two paintings from the galleries, enlarged on cloth, fill the arches on either side, stretched by cords from poles on the jambs.',
    build(kit) {
      made ??= { cloth: cloths(), cords: cords() };
      kit.add(made.cloth, bannerCloth, new THREE.Matrix4());
      kit.add(made.cords, hunt.latticeBronze, new THREE.Matrix4());
    },
  },
];
