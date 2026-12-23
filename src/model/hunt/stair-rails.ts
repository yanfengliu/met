/**
 * The Grand Staircase's brass handrails (P3, interior-images.md #9 and #82 at native size): round bars on brackets along the ashlar of both walls. On the upper
 * flight the bar swings out in a double bend before it would meet the shelf, runs on past the shelf's edge and ends curled down on a thin post at the head,
 * from which a black cord sags across the shelf to the arcade.
 * Drawn on the side walls' frames (./stair-walls.ts): x east from the room's middle, y over the second floor, z into the stair from the stones' faces.
 */
import * as THREE from 'three';

import { turn, type Turn } from '../lib/turned-column.js';
import { STAIR_FOOT_Z, STAIR_GOING, STAIR_MID_BACK_Z, STAIR_MID_FRONT_Z, STAIR_TOP_Z } from './dims.js';
import { CLEAN, Painted } from './hall-build.js';
import { tube } from './hall-carving.js';
import { ARCADE, FOOT, MID_Z, RISE, WALL } from './stair-dims.js';

/** The bar's height over the steps' edges and its radius, how far it stands off the stones and, past the bend, off them before the shelf. */
const BAR = { up: 0.87, r: 0.021, out: 0.17, clear: WALL.face - 2.68 } as const;
/** The bend, along Z. */
const BEND = { from: -53.35, to: -54.5 } as const;
/** Brackets stand about this far apart along the slope. */
const PITCH = 1.3;
/** The post at the head. */
const POST = { z: STAIR_TOP_Z - 0.085, height: BAR.up - BAR.r } as const;
const CORD = new THREE.Color(0.02, 0.018, 0.016);

const V = (z: number, y: number, out: number): THREE.Vector3 => new THREE.Vector3(z - MID_Z, y, out);
const smooth = (t: number): number => t * t * (3 - 2 * t);

/** The bar over the lower flight's edges and over the upper's. */
const lower = (z: number): THREE.Vector3 => V(z, FOOT + RISE + ((STAIR_FOOT_Z - z) / STAIR_GOING) * RISE + BAR.up, BAR.out);
const upper = (z: number): THREE.Vector3 => V(z, ((STAIR_TOP_Z - z) / STAIR_GOING) * RISE + BAR.up, BAR.out + (BAR.clear - BAR.out) * smooth(Math.min(1, Math.max(0, (z - BEND.from) / (BEND.to - BEND.from)))));

type Draw = Parameters<typeof tube>[0];

/** A bar through `points`, flat at both ends. */
function bar(b: Draw, points: readonly THREE.Vector3[], r: number, sides: number): void {
  const [first, second] = [points[0], points[1]];
  const [last, before] = [points.at(-1), points.at(-2)];
  if (!first || !second || !last || !before) return;
  tube(b, [first.clone().lerp(second, -0.001), ...points, last.clone().lerp(before, -0.001)], () => r, sides);
}

/** A bar's end turned back to the wall: from inside it out to the bar's line, `step` beyond the first point toward `way`. */
const turnedIn = (p: THREE.Vector3, way: 1 | -1): THREE.Vector3[] => [
  new THREE.Vector3(p.x + way * 0.1, p.y, -0.02), new THREE.Vector3(p.x + way * 0.1, p.y, p.z - 0.05), new THREE.Vector3(p.x + way * 0.085, p.y, p.z - 0.018), new THREE.Vector3(p.x + way * 0.05, p.y, p.z),
];

/** A rose on the wall, an arm out of it and up under the bar at `q`. */
function bracket(b: Draw, q: THREE.Vector3, from = 0): void {
  const y = q.y - 0.085;
  const p = (z: number, up = y): THREE.Vector3 => new THREE.Vector3(q.x, up, z);
  bar(b, [p(from - 0.012), p(q.z - 0.035), p(q.z - 0.006, y + 0.02), p(q.z, q.y - 0.005)], 0.0085, 4);
  bar(b, [p(from - 0.012), p(from + 0.012)], 0.032, 7);
}

function post(b: Draw): void {
  const mark = b.vertexCount;
  const run: readonly Turn[] = [
    [0, 0, 0, -1], [0.052, 0, 0.7, -0.7], [0.052, 0.012, 0.8, 0.6], [0.02, 0.026, 0.6, 0.8], [0.0135, 0.05, 1, 0.1], [0.0135, POST.height - 0.09, 1, 0], [0.024, POST.height - 0.075, 0.9, -0.2],
    [0.024, POST.height - 0.045, 0.9, 0.2], [0.012, POST.height - 0.03, 0.8, 0.4], [0.012, POST.height, 1, 0], [0, POST.height, 0, 1],
  ];
  turn(b, [run], 8);
  b.transform(mark, new THREE.Matrix4().makeTranslation(POST.z - MID_Z, 0, BAR.clear));
}

/** Both walls' rails in one piece (`stair.brass`, whose geometry says what is brass and what is cord). */
export function handrails(walls: readonly THREE.Matrix4[]): THREE.BufferGeometry {
  const p = new Painted();
  for (const m of walls) {
    p.turned(m, () => {
      p.paint(CLEAN, (b) => {
        const [foot, head] = [STAIR_FOOT_Z + 0.1, STAIR_MID_FRONT_Z - 0.1];
        bar(b, [...turnedIn(lower(foot), 1), lower(foot), lower(head), ...turnedIn(lower(head), -1).reverse()], BAR.r, 6);
        const start = STAIR_MID_BACK_Z + 0.1;
        const bend = Array.from({ length: 9 }, (_, k) => upper(BEND.from + ((BEND.to - BEND.from) * k) / 8));
        const top = upper(STAIR_TOP_Z);
        const curl = Array.from({ length: 5 }, (_, k) => {
          const a = Math.PI / 2 + (k / 4) * Math.PI * 1.2;
          return new THREE.Vector3(POST.z - MID_Z - 0.05 + 0.045 * Math.cos(a), top.y - 0.045 + 0.045 * Math.sin(a), top.z);
        });
        bar(b, [...turnedIn(upper(start), 1), upper(start), ...bend, upper(STAIR_TOP_Z + 0.05), new THREE.Vector3(top.x - 0.05, top.y, top.z), ...curl], BAR.r, 6);
        for (const [run, z0, z1] of [[lower, foot - 0.25, head + 0.25], [upper, start - 0.25, BEND.from - 0.1]] as const) {
          const n = Math.max(1, Math.round(run(z0).distanceTo(run(z1)) / PITCH));
          for (let k = 0; k <= n; k++) bracket(b, run(z0 + ((z1 - z0) * k) / n));
        }
        // Past the bend the bar's one hold is on the shelf's corona, where it passes that.
        const hold = upper(STAIR_TOP_Z + 2.12);
        bracket(b, hold, WALL.face - WALL.shelf - 0.09);
        post(b);
      });
      p.paint(CORD, (b) => {
        const from = V(POST.z, POST.height - 0.06, BAR.clear - 0.02);
        const to = V(-56.76, POST.height - 0.02, WALL.face - ARCADE.face - 0.01);
        bar(b, Array.from({ length: 7 }, (_, k) => {
          const t = k / 6;
          const q = from.clone().lerp(to, t);
          q.y -= 0.085 * 4 * t * (1 - t);
          return q;
        }), 0.011, 5);
      });
    });
  }
  return p.build();
}
