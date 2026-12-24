/**
 * Lit wall cases of the Lehman Wing: maiolica in gallery 950, small precious things in 951 and glass in 954 (the galleries' names on the floor map). Each is a
 * panelled base, a lined back between two ends, a shelf, a head with a strip of light under it, and one pane in front. Their arrangement, woods and
 * linings are choices; what stands in them is in ../galleries/lehman.ts.
 */
import { Matrix4, Vector3 } from 'three';

import { skin } from './lehman-finish.js';
import { FACE, type Fit } from './lehman-fit.js';
import { WALLS } from './lehman-hang.js';
import { panel, wrap } from './lehman-joinery.js';
import { middleOf, ROOM_FLOOR_Y } from './lehman-room-plan.js';
import type { Run, Skin, V3 } from './lehman-run.js';

const F = ROOM_FLOOR_Y;

interface Case {
  readonly wall: string;
  /** Its middle, right of the wall's middle, and its width. */
  readonly at: number;
  readonly w: number;
  readonly panels: number;
  readonly wood: Skin;
  readonly lining: Skin;
  /** One work alone stands on a block instead of on a shelf's two rows. */
  readonly alone?: boolean;
}

const slate = skin('lining', '#5d7282', 1);
const cream = skin('lining', '#cfc3a8', 2);
const wine = skin('lining', '#6e2230', 3);
const painted = skin('wood', '#6a4a31', 1);
const walnut = skin('wood', '#5b3a26', 1);
const pale = skin('wood', '#a57a4c', 4);

export const CASES = Object.freeze({
  maiolicaNorth: { wall: '950/outer', at: 0, w: 3.2, panels: 3, wood: painted, lining: slate },
  maiolicaEast: { wall: '950/east', at: 0, w: 2.6, panels: 2, wood: painted, lining: slate },
  maiolicaWest: { wall: '950/951', at: 1.15, w: 2, panels: 2, wood: painted, lining: slate },
  cup: { wall: '951/north', at: 0, w: 1.2, panels: 1, wood: walnut, lining: wine, alone: true },
  altar: { wall: '951/west', at: 0, w: 1.2, panels: 1, wood: walnut, lining: wine, alone: true },
  cistern: { wall: '951/south', at: 0, w: 1.2, panels: 1, wood: walnut, lining: wine, alone: true },
  glassLeft: { wall: '954/outer', at: -2.24, w: 1.8, panels: 2, wood: pale, lining: cream },
  glassRight: { wall: '954/outer', at: 2.24, w: 1.8, panels: 2, wood: pale, lining: cream },
} satisfies Record<string, Case>);
export type CaseName = keyof typeof CASES;

/** Heights over the floor and depth, the same for all: a base to 0.98 m, a shelf at 1.6 m, the opening's head at 2.24 m. */
export const CASE = { base: 0.98, shelf: 1.6, block: 1.2, head: 2.24, top: 2.44, depth: 0.46 } as const;
/** How far out of the wall a thing's middle stands in a case. */
const STANDS = 0.2;

const all = Object.values(CASES) as readonly Case[];
const wallOf = (c: Case): { readonly run: Run; readonly s: number } => {
  const run = WALLS.get(c.wall);
  if (!run) throw new Error(`lehman-cases.ts: no wall ${c.wall}`);
  return { run, s: run.length / 2 + c.at };
};

/** Where a thing stands in a case: `u` right of its middle, on the base, on the shelf or on the block. */
export function inCase(name: CaseName, u: number, row: 'base' | 'shelf' | 'block', out = STANDS): { readonly x: number; readonly z: number; readonly floor: number; readonly facing: number } {
  const { run, s } = wallOf(CASES[name]);
  const [x, z] = run.plan(s + u, out);
  return { x, z, floor: F + (row === 'shelf' ? CASE.shelf + 0.006 : CASE[row]), facing: run.facing };
}

/** The panes, as unit boxes set in the world (centred in width and depth, standing on their foot). */
export const PANES: readonly Matrix4[] = [
  ...all.map((c) => {
    const { run, s } = wallOf(c);
    return paneAt(run, s, F + CASE.base, c.w - 0.09, CASE.head - CASE.base, CASE.depth - 0.012, 0.01);
  }),
  // The clear case on the small cupboard by 956's door to 957 (#170).
  (() => {
    const run = WALLS.get('956/957');
    if (!run) throw new Error('lehman-cases.ts: no wall 956/957');
    return paneAt(run, run.length / 2 + 2.34, F + 1.09, 0.66, 0.3, 0.3, 0.36);
  })(),
];

function paneAt(run: Run, s: number, y: number, w: number, h: number, d: number, thick: number): Matrix4 {
  const [x, , z] = run.at(s, 0, d);
  return new Matrix4().makeRotationY(run.facing).scale(new Vector3(w, h, thick)).setPosition(x, y, z);
}

/** Each case's wall and its middle along it. */
export const CASE_WALLS: readonly { readonly wall: string; readonly run: Run; readonly s: number }[] = all.map((c) => ({ wall: c.wall, ...wallOf(c) }));

/** One light in each case's head, for the light tracer. */
export const CASE_LIGHTS: readonly V3[] = all.flatMap((c) => {
  const { run, s } = wallOf(c);
  const n = Math.max(1, Math.round(c.w / 2));
  return Array.from({ length: n }, (_, i) => run.at(s + (c.w * (i + 0.5)) / n - c.w / 2, F + CASE.head - 0.07, CASE.depth - 0.1));
});

export function drawCases(fit: Fit): void {
  const glow = skin('glow', '#fff1d9', 1.3);
  const shelf = skin('paint', '#c9d3cd');
  for (const c of all) {
    fit.within(middleOf(c.wall));
    const { run, s } = wallOf(c);
    const [s0, s1, d] = [s - c.w / 2, s + c.w / 2, CASE.depth];
    const [base, head, top] = [F + CASE.base, F + CASE.head, F + CASE.top];
    // The base: panels between a plinth and a cap.
    const plain: Skin = { ...skin('panel', '#000000'), rgb: c.wood.rgb };
    const [p0, p1] = [F + 0.11, base - 0.05];
    const wide = (s1 - s0) / c.panels;
    for (let i = 0; i < c.panels; i++) panel(fit, run, [s0 + wide * i, s0 + wide * (i + 1), p0, p1], d, { s: s0 + wide * (i + 0.5), y: (p0 + p1) / 2, w: wide - 0.13, h: p1 - p0 - 0.12 }, plain);
    // Its foot stands before the room's skirting, its body against the wall.
    const over = F + 0.18;
    fit.box(run, s0, s1, F, over, 0.029, d, c.wood, FACE.left | FACE.right | FACE.bottom);
    fit.box(run, s0, s1, over, base, 0, d, c.wood, FACE.left | FACE.right);
    fit.box(run, s0, s1, over, base, 0, 0.029, c.wood, FACE.bottom);
    fit.box(run, s0, s1, F, p0, 0, d, c.wood, FACE.front);
    fit.box(run, s0, s1, p1, base, 0, d, c.wood, FACE.front);
    fit.box(run, s0, s1, F, base, 0, d, c.lining, FACE.top);
    wrap(fit, run, s0, s1, d, [[0, p1], [0.022, p1 + 0.012], [0.022, base - 0.008], [0, base]], c.wood);
    // Its lined back, its ends and its head.
    fit.box(run, s0 + 0.03, s1 - 0.03, base, head, 0, 0.02, c.lining, FACE.front | FACE.top | FACE.bottom);
    for (const x of [s0, s1 - 0.03]) fit.box(run, x, x + 0.03, base, head, 0, d, c.wood);
    fit.box(run, s0, s1, head, top, 0, d, c.wood, FACE.front | FACE.left | FACE.right | FACE.top | FACE.bottom);
    wrap(fit, run, s0, s1, d, [[0, top - 0.08], [0.03, top - 0.05], [0.045, top - 0.02], [0.045, top], [0, top]], c.wood);
    fit.box(run, s0 + 0.05, s1 - 0.05, head - 0.022, head, d - 0.07, d - 0.03, glow, FACE.front | FACE.back | FACE.bottom | FACE.top);
    if (c.alone) fit.box(run, s - 0.3, s + 0.3, base, F + CASE.block, 0.03, 0.37, c.lining, FACE.front | FACE.left | FACE.right | FACE.top | FACE.bottom);
    else fit.box(run, s0 + 0.03, s1 - 0.03, F + CASE.shelf - 0.006, F + CASE.shelf + 0.006, 0.02, d - 0.12, shelf, FACE.front | FACE.top | FACE.bottom);
  }
  // A drawing on a slope in the small clear case of 956.
  const run = WALLS.get('956/957');
  if (!run) return;
  fit.within(middleOf('956/957'));
  const m = run.length / 2 + 2.34;
  const y = F + 1.115;
  fit.board([run.at(m - 0.2, y, 0.41), run.at(m - 0.2, y + 0.16, 0.18), run.at(m + 0.2, y + 0.16, 0.18), run.at(m + 0.2, y, 0.41)], 0.012, walnut, skin('paint', '#e7dcc2'));
}
