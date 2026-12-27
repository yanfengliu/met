/**
 * Sheets of hair, beard and cloth for the front's portraits: strands that run side by side between a few guide lines, each a ridge between two grooves. The grooves
 * hold the dirt, and in hair the finish draws the finer strands (../finish-carving.ts), so that a sheet keeps to a few dozen triangles.
 * The portraits differ in the parting and fall of the hair, and the cut of the collar and cloak (exterior-images.md #11, #84 and #85).
 * Units metres. Every sheet is closed down to an upright plane behind it (./relief.ts `reliefInto`).
 */
import * as THREE from 'three';

import { LEAF, leafMark, LOCK } from '../finish-carving.js';
import type { CarvedBuilder } from './carve.js';
import { reliefInto } from './relief.js';

export type Point = readonly [number, number, number];
/** Across one strand from its first groove: the share of its width, the height over the groove as a share of `deep`, and the soot. */
type Strand = readonly (readonly [across: number, height: number, soot: number])[];

export interface Sheet {
  /** The guide lines from its first edge to its last, two to four, each through four points from the root to the tip. */
  readonly lines: readonly (readonly Point[])[];
  /** Strands side by side, and how far each stands over its grooves. */
  readonly strands: number;
  readonly deep: number;
  /** Hair, hair that lies in shade, hair that is only seen from afar, cloth that hangs in folds between sharp grooves, or a surface that is smooth all over. */
  readonly kind: 'hair' | 'mane' | 'curls' | 'cloth' | 'smooth';
  /** How far the strands swing to and fro, in strands, and how often from root to tip. */
  readonly wave?: readonly [amount: number, times: number];
  /** How much every strand swells and sinks along it, as a share of its height, and how often: curls. */
  readonly curls?: readonly [amount: number, times: number];
  /** Points along it. */
  readonly steps?: number;
  /** Its dirt where nothing else gives any. */
  readonly soot?: number;
}

const STRANDS: Readonly<Record<Sheet['kind'], Strand>> = {
  hair: [[0, 0, 0.8], [0.5, 1, 0.05]],
  mane: [[0, 0, 0.8], [0.5, 1, 0.05]],
  curls: [[0, 0, 0.8], [0.5, 1, 0.05]],
  cloth: [[0, 0, 0.62], [0.13, 0.9, 0.05], [0.84, 0.95, 0.06]],
  smooth: [[0, 1, 0]],
};

/** What each of equally spaced points gives to the curve through them all, at a share t of the way. */
function weigh(out: Float64Array, t: number): void {
  const n = out.length;
  for (let i = 0; i < n; i++) {
    let share = 1;
    for (let j = 0; j < n; j++) if (j !== i) share *= (t * (n - 1) - j) / (i - j);
    out[i] = share;
  }
}

/** The surface through the guide lines: writes its point at a share s across them and t along them. */
function surface(guides: readonly (readonly THREE.Vector3[])[]): (s: number, t: number, out: THREE.Vector3) => THREE.Vector3 {
  const [ofLine, ofPoint] = [new Float64Array(guides.length), new Float64Array(guides[0]?.length ?? 0)];
  return (s, t, out) => {
    weigh(ofLine, s);
    weigh(ofPoint, t);
    out.set(0, 0, 0);
    for (let i = 0; i < guides.length; i++) {
      const guide = guides[i];
      if (guide === undefined) continue;
      const weight = ofLine[i] ?? 0;
      for (let j = 0; j < guide.length; j++) {
        const p = guide[j];
        if (p !== undefined) out.addScaledVector(p, weight * (ofPoint[j] ?? 0));
      }
    }
    return out;
  };
}

/** Lays a sheet: `place` puts its points where they belong, `next` makes its strands unlike one another, and `back` is the plane that it is closed down to. */
export function sheetInto(b: CarvedBuilder, sheet: Sheet, place: (p: Point) => THREE.Vector3, next: () => number, back: number): void {
  const { lines, strands, deep, kind, wave: [amount, times] = [0, 1], curls: [swell, often] = [0.22, 1.6], steps = 6, soot = 0.04 } = sheet;
  const hair = kind === 'hair' || kind === 'mane' || kind === 'curls';
  const at = surface(lines.map((line) => line.map(place)));
  const strand = STRANDS[kind];
  const own = Array.from({ length: strands + 1 }, () => [next(), next()] as const);
  const across = [...Array.from({ length: strands }, (_, k) => strand.map((point) => [k, ...point] as const)).flat(), [strands, 0, strand[0]?.[1] ?? 0, strand[0]?.[2] ?? 0] as const];
  const last = across.length - 1;
  const [e, f, g, out] = Array.from({ length: 4 }, () => new THREE.Vector3()) as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3];
  /** The normal there, by its neighbours a fiftieth away. */
  const normal = (s: number, t: number): THREE.Vector3 => {
    e.subVectors(at(s, Math.min(1, t + 0.02), e), at(s, Math.max(0, t - 0.02), g));
    f.subVectors(at(Math.min(1, s + 0.02), t, f), at(Math.max(0, s - 0.02), t, g));
    return out.crossVectors(e, f).normalize();
  };
  // Its front looks out whichever way round its lines are given.
  const turned = normal(0.5, 0.5).z < 0;
  const rows = across.map((): THREE.Vector3[] => []);
  for (let i = 0; i <= steps; i++) {
    let least = 0;
    across.forEach(([k, share, height], j) => {
      const [phase, long] = own[k] ?? [0, 0];
      const edge = j === 0 || j === last;
      // Every strand is a little longer or shorter than the next, and ends past the grooves beside it.
      const t = (i / steps) * (hair && !edge ? (share > 0 ? 0.97 + 0.09 * long : 0.93) : 1);
      const swing = amount * Math.sin(2 * Math.PI * (times * t + 0.1 * k)) * Math.sin(Math.PI * Math.min(1, 1.4 * t + 0.1)) ** 0.5;
      // However they swing, they keep their order.
      const s = edge ? k / strands : Math.min(1 - (0.12 * (last - j)) / strands, Math.max(least, (k + share + swing + (hair ? 0.3 * (phase - 0.5) : 0)) / strands));
      least = s + 0.12 / strands;
      const m = at(s, t, new THREE.Vector3());
      if (!edge && kind !== 'smooth') {
        const lift = deep * (height * (hair ? 0.8 + 0.4 * phase + swell * Math.sin(2 * Math.PI * (often * t + phase)) : 1) - 0.35);
        // At both ends straight out, so that the outline stays where it is.
        if (i === 0 || i === steps) m.z += lift;
        else m.addScaledVector(normal(s, t), turned ? -lift : lift);
      }
      // Never behind the plane that it is closed down to.
      rows[j]?.push(m.setZ(Math.max(m.z, back + 0.002)));
    });
  }
  const strandAt = (j: number): number => (across[j]?.[0] ?? 0) + (across[j]?.[1] ?? 0);
  const order = turned ? [...rows].reverse() : rows;
  const from = (j: number): number => (turned ? last - j : j);
  const dirt = (j: number): number => soot + (1 - soot) * (kind === 'smooth' ? 0 : (across[from(j)]?.[3] ?? 0));
  if (!hair) reliefInto(b, order, (_i, j) => dirt(j), back);
  else reliefInto(b, order, (i) => (0.05 + (0.5 * i) / steps) / LEAF.along, back, { mark: (_i, j) => leafMark(kind, (strandAt(from(j)) - Math.floor(strands / 2)) * LOCK) });
}
