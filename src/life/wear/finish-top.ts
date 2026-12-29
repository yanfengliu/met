/** From a settled top, coat or dress to its part: sheet, meshes, and the band, collar, hood and buttons sewn on. */
import { hitBall } from '../body/form.js';
import type { Body } from '../body/form.js';
import type { Hit } from '../body/tube.js';
import { SLOT } from '../draw/mesh.js';
import type { MeshBuilder } from '../draw/mesh.js';
import { chart } from '../draw/atlas.js';
import type { Rect, Sheet } from '../draw/atlas.js';
import { B, RIGHT_ARM, type V3 } from '../rig/skeleton.js';
import { held, type Hold, type Weights } from '../rig/weights.js';
import { Shoulders, button, collar, hood } from './collar.js';
import type { CollarCut } from './collar.js';
import { finish, sampler, skyLeft } from './finish.js';
import type { Part, Piece } from './finish.js';
import { topPaint } from './paint-tops.js';
import type { Print, TopStyle } from './paint-tops.js';
import type { Solid } from './cloth.js';
import { grown, shoulder, smooth } from './cut.js';
import { idAt, type Strip } from './pattern.js';
import { add, dot, sub } from './strap.js';
import { RING, TRUNK, YOKE_ROWS } from './top.js';
import type { Hung, TopCut } from './top.js';
import { tensionPaint } from './tension.js';
import { neckband, turnEdges, turnIn, unit } from './trim.js';

export interface TopLook {
  readonly style: Omit<TopStyle, 'armpit' | 'edge'>;
  readonly slot: 'top' | 'outer';
  readonly band?: { readonly wide: number; readonly proud: number; readonly gap: number };
  readonly collar?: CollarCut;
  readonly hood?: number;
  /** Buttons down the front: metres from the neckline to the first, between two, how many, and metres to the side of the middle. */
  readonly buttons?: readonly [first: number, every: number, count: number, side: number];
  /** Worn under something whose settled hem hangs at this height at most: only what shows between its edges and below it is kept. `shut`: under something buttoned, so only the neck shows. */
  readonly under?: { readonly hem: number; readonly shut: boolean };
}

const YOKE: Rect = { x: 0, y: 0, w: 512, h: 72 }, BODY: Rect = { x: 0, y: 72, w: 336, h: 184 };
const ARMS: readonly [Rect, Rect] = [{ x: 336, y: 72, w: 88, h: 184 }, { x: 424, y: 72, w: 88, h: 184 }];

/** Columns from the middle of the front that stay of a shirt under a jacket: at the neck, and from the chest down. */
const SHOWS = { neck: 19, chest: 11 };
/** The neckband follows rows 0 to 2. Keep the cloth directly under it even at the back of a jacket. */
const BAND_ROWS = 2;
/** Rows of the yoke that a jacket's collar leaves open. */
const NECK_ROWS = 6;

export function finishTop(body: Body, w: Weights, hung: Hung, cut: TopCut, look: TopLook, layer: number, print?: Print, like?: Sheet): Part {
  if (look.under !== undefined) for (const x of [hung.x, hung.folds.settled]) recede(hung, x, body);
  const { yoke, trunk, sleeves, x, garment } = hung, slot = SLOT[look.slot];
  const base = topPaint(hung, {
    ...look.style, armpit: body.armpit, ...(print === undefined ? {} : { print }),
    ...(cut.open === undefined ? {} : { edge: [cut.open[2], cut.open[1], cut.bottom] as const }),
  });
  // The first sheet supplies the facings and shade of every print.
  const paint = like === undefined ? tensionPaint(base, hung, body, cut, look.style) : base;
  // What arms and trunk keep from each other changes as they move: the shader sees to that (../draw/shade.ts).
  const sky = (...solids: Solid[]): ((p: V3, n: V3) => number) => {
    const around = solids.map((s) => grown(s, cut.over * 0.5));
    return (p, n) => skyLeft(around, p, n);
  };
  const long = cut.bottom < body.crotch, hold = (p: V3): ReturnType<Weights['top']> => w.top(p, false, long), shade = sky(body.trunk, body.neck, ...(long ? body.thigh : [])), shadeSleeve = sky(...body.upperArm, ...body.forearm);
  const holdSleeve = (p: V3): ReturnType<Weights['top']> => w.top(p, cut.sleeve < 0.2 ? 'cap' : true);
  const hidden = (at: number, all: number, shows: number): boolean => at >= shows && at < all - shows;
  const pieces: Piece[] = [
    { strip: yoke, rect: YOKE, paint: paint.yoke, hold, shade, joined: [false, true], ...(look.under !== undefined ? { skip: (i: number, j: number, toRow: number, toCol: number) => (toRow > BAND_ROWS || look.band === undefined) && [j, toCol].every((c) => hidden((RING / 2 + c) % RING, RING, i < NECK_ROWS ? SHOWS.neck : look.under?.shut === true ? 5 : SHOWS.chest)) } : {}) },
    { strip: trunk, rect: BODY, paint: paint.trunk, hold, shade, joined: [true, false], hangs: !long, ...(look.under !== undefined ? { skip: (_i: number, j: number, toRow: number, toCol: number) => look.under?.shut === true || [j, toCol].every((c) => hidden((TRUNK / 2 + c) % TRUNK, TRUNK, SHOWS.chest) && (x[idAt(trunk, toRow, c) * 3 + 1] ?? 0) > (look.under?.hem ?? 0) + 0.05) } : {}) },
  ];
  if (look.under === undefined) sleeves.forEach((strip, k) => {
    const side = k === 0 ? 0 : 1;
    const carry = cut.sleeve > 0.5 ? fullSleeve(body, side, x, strip, (cut.grip?.[1] ?? 0) > 0, holdSleeve) : holdSleeve;
    pieces.push({ strip, rect: ARMS[side], paint: paint.sleeve, hold: carry, shade: shadeSleeve });
  });
  const neck = [body.trunk, body.neck].map((s) => grown(s, cut.over));
  const bound = look.style.binding !== undefined && print === undefined;
  const sewn = { slot, sheet: layer, hold, ...(print === undefined ? {} : { print: (ring: number, d: number) => chart(YOKE, yoke.rows - 1, yoke.closed ? yoke.cols : yoke.cols - 1, Math.min(11, d / 0.0105), hung.yokeAt(ring)) }) };
  return finish(garment, x, hung.folds, slot, layer, pieces, (out, step, n, before) => {
    if (look.band !== undefined && step < 4) neckband(out, yoke, x, n, before, neck, hold, { slot, sheet: layer, ...look.band, second: bound }, step);
    if (look.collar !== undefined || look.hood !== undefined) {
      const on = new Shoulders(hung, n, neck);
      if (look.collar !== undefined) collar(out, on, look.collar, sewn, step);
      if (look.hood !== undefined) hood(out, on, { ...sewn, seed: look.hood }, step);
    }
    if (step > 1) return;
    if (look.buttons !== undefined) buttons(out, hung, n, look.buttons, sewn);
    if ((cut.grip === undefined || look.style.rib === true) && look.under?.shut !== true) turnIn(out, trunk, x, n, before, hold, slot, layer, print === undefined ? {} : { print: BODY });
    if (look.under === undefined) sleeves.forEach((s, k) => { turnIn(out, s, x, n, before, holdSleeve, slot, layer, print === undefined && !bound ? {} : { print: ARMS[k === 0 ? 0 : 1] }); });
    if (look.band === undefined && look.collar === undefined && look.hood === undefined) turnIn(out, yoke, x, n, before, hold, slot, layer, { first: true });
    if (cut.open !== undefined) turnEdges(out, [yoke, trunk], x, n, before, hold, slot, layer);
  }, like);
}

/** A long sleeve slips up the arm as the cloth settles. Measure the inside of the bend on
 * the settled cloth so neighbouring folds turn together. Keep the armhole and cuff sewn on. */
function fullSleeve(body: Body, side: 0 | 1, x: Float64Array, strip: Strip, gathered: boolean, cut: (p: V3) => Hold): Piece['hold'] {
  const o = side * RIGHT_ARM, joints = body.joints.p;
  const a = joints[B.arm + o], e = joints[B.forearm + o], w = joints[B.hand + o];
  if (!a || !e || !w) throw Error('Missing sleeve joint');
  const upper = unit(sub(e, a)), lower = unit(sub(w, e)), along = unit(add(upper, lower)), inside = unit(sub(lower, upper));
  const twistEnd = Math.hypot(...sub(w, e)) * 0.8;
  return (p, i, j) => {
    if (i === 0 || i === strip.rows - 1) return cut(p);
    const k = idAt(strip, i, j) * 3, offset = sub([x[k] ?? 0, x[k + 1] ?? 0, x[k + 2] ?? 0], e);
    const d = dot(offset, along), depth = dot(offset, inside);
    const crease = smooth(-0.022, 0.015, depth) * (1 - smooth(0.07, 0.18, Math.abs(d)));
    if (crease === 0) return cut(p);
    const m = new Map<number, number>();
    const give = (bone: number, amount: number): void => {
      if (amount > 0.002) m.set(bone, (m.get(bone) ?? 0) + amount);
    };
    if (crease < 1) {
      const raw = cut(p);
      raw.bone.forEach((bone, index) => { give(bone, (raw.share[index] ?? 0) * (1 - crease)); });
    }
    // A gripping cuff piles cloth up behind it. Keep those deep folds turning with
    // the elbow. A free cuff can release the fold sooner without pinching the forearm.
    const span = Math.max(0.04, 0.035 + 0.4 * depth), twist = smooth(0.05, twistEnd, d);
    const half = d <= 0 || gathered ? crease / (1 + (Math.abs(d) / span) ** 1.25)
      : crease * Math.max(0, 1 - d / (Math.max(0.04, 0.018 + 0.9 * depth) + 0.62 * d));
    give(B.elbowHalf + side, half);
    give((d < 0 ? B.arm : B.forearm) + o, (crease - half) * (1 - twist));
    give(B.twist + side, (crease - half) * twist);
    return held(m);
  };
}

/** A shirt under a jacket stays clear of it: away from the middle, and above the belt, it lies as close to the body as a layer can. */
function recede({ yoke, trunk }: Hung, x: Float64Array, body: Body): void {
  const done = new Set<number>(), hit: Hit = { d: 0, nx: 0, ny: 0, nz: 0 };
  const solids: Solid[] = [body.trunk, body.neck, ...body.upperArm.map(shoulder), ...body.bust.map((b): Solid => ({ hit: (px, py, pz, into) => hitBall(b, px, py, pz, into) }))];
  for (const [s, all] of [[yoke, RING], [trunk, TRUNK]] as const)
    for (let i = 0; i < s.rows; i++)
      for (let j = 0; j < s.cols; j++) {
        const id = idAt(s, i, j) * 3, at = (all / 2 + j) % all, far = Math.min(at, all - at);
        if (done.has(id)) continue;
        done.add(id);
        const share = smooth(2, 5, far) * (s === yoke ? smooth(NECK_ROWS - 4, NECK_ROWS, i) : 1) * smooth(body.waist - 0.03, body.waist + 0.06, x[id + 1] ?? 0);
        if (share <= 0) continue;
        let d = 9, nx = 0, ny = 0, nz = 0;
        for (const solid of solids) {
          solid.hit(x[id] ?? 0, x[id + 1] ?? 0, x[id + 2] ?? 0, hit);
          if (hit.d < d) [d, nx, ny, nz] = [hit.d, hit.nx, hit.ny, hit.nz];
        }
        const by = Math.max(0, d - 0.012 + 0.008 * smooth(5, 9, far)) * share;
        x[id] = (x[id] ?? 0) - nx * by;
        x[id + 1] = (x[id + 1] ?? 0) - ny * by;
        x[id + 2] = (x[id + 2] ?? 0) - nz * by;
      }
}

function buttons(out: MeshBuilder, hung: Hung, n: Float64Array, [first, every, count, side]: readonly [number, number, number, number], sewn: { slot: number; sheet: number; hold: (p: V3) => ReturnType<Weights['top']> }): void {
  const { yoke, trunk, x } = hung, into = new Float64Array(3);
  const readers = [[yoke, sampler(yoke, x), sampler(yoke, n), YOKE_ROWS - 1], [trunk, sampler(trunk, x), sampler(trunk, n), trunk.rows - 1]] as const;
  for (const sign of side === 0 ? [1] : [1, -1]) {
    let d = 0, last: V3 | undefined, next = first, left = count;
    readers.forEach(([, place, face, rows], k) => {
      for (let i = 0; i <= rows * 6 && left > 0; i++) {
        const row = i / 6, off = side / 0.0155, col = k === 0 ? hung.yokeAt(0) + sign * off : hung.trunkAt(0) + sign * off;
        place(row, col, into);
        const p: V3 = [into[0] ?? 0, into[1] ?? 0, into[2] ?? 0];
        if (last !== undefined) d += Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]);
        last = p;
        if (d < next) continue;
        face(row, col, into);
        button(out, p, [into[0] ?? 0, into[1] ?? 0, into[2] ?? 1], side === 0 ? 0.0056 : 0.0095, sewn.hold(p), sewn.slot, sewn.sheet);
        next += every;
        left--;
      }
    });
  }
}
