/** Hair as shells that stand off the scalp. Their rows run with the strands from the crown, the parting or the tie to the ends; their sheet carries the locks (./locks.ts). */
import { B } from '../rig/skeleton.js';
import type { V3 } from '../rig/skeleton.js';
import { rigid } from '../rig/weights.js';
import type { Hold } from '../rig/weights.js';
import { Sheet } from '../draw/atlas.js';
import type { Rect } from '../draw/atlas.js';
import { SEAMS } from '../draw/hollows.js';
import { MeshBuilder, SLOT, addGrid } from '../draw/mesh.js';
import { sampler } from '../wear/finish.js';
import type { Part } from '../wear/finish.js';
import { field, step, strands } from './locks.js';
import type { Locks, Strand } from './locks.js';
import { MIDDLE } from './skull.js';
import { tufts } from './tufts.js';

export interface Shell {
  readonly rows: number;
  readonly cols: number;
  /** A place on the shell in face millimetres: `v` from root (0) to end (1), `turn` from −0.5 to 0.5 round from the middle of the face. */
  readonly at: (v: number, turn: number) => V3;
  readonly locks: Locks;
  /** Lumps that the mesh carries, millimetres. */
  readonly rough: number;
  /** Texel rows of the sheet. */
  readonly share: number;
  /** The shell runs from side to side and is open in front. */
  readonly open?: boolean;
  /** How dense the hair is, 0 to 1: under 1 only some strands are there. */
  readonly thin?: (v: number, turn: number) => number;
  /** All of its first row is one point. */
  readonly pole?: V3;
  /** Which bones carry a place given in metres; the skull when absent. */
  readonly hold?: (place: V3) => Hold;
  /** Share of the way before which nothing grows, by the turn from the middle of the face. */
  readonly bald?: (turn: number) => number;
  /** Pushes a place off the garment it falls over; `whole`: the shell gives way all round, as a tail does. */
  readonly worn?: (p: V3) => V3;
  readonly whole?: boolean;
}

interface Layer {
  readonly shell: Shell;
  readonly rect: Rect;
}

/** A surface's points and facings, whole rows and columns, in metres. */
interface Web {
  readonly points: Float64Array;
  readonly normals: Float64Array;
  readonly across: number;
  readonly length: number;
}

export function hairPart(shells: readonly Shell[], seed: number, eyes: V3, scale: number, layer: number): Part {
  const k = scale / 1000, sheet = new Sheet(), layers: Layer[] = [];
  let y = 0;
  for (const shell of shells) {
    layers.push({ shell, rect: { x: 0, y, w: 512, h: shell.share } });
    y += shell.share;
  }
  const webs = layers.map((l, i) => weave(l, seed + i * 31, eyes, k));
  layers.forEach((l, i) => {
    const web = webs[i];
    if (web !== undefined) bakeLocks(sheet, l, web, seed + i * 31);
  });
  const skull = rigid(B.head);
  const meshes = [1, 2, 4].map((every) => {
    const out = new MeshBuilder();
    layers.forEach(({ shell, rect }, i) => {
      const web = webs[i], { bald } = shell;
      if (web === undefined) return;
      const read = (from: Float64Array, row: number, col: number): V3 => {
        const o = (row * web.across + col) * 3;
        return [from[o] ?? 0, from[o + 1] ?? 0, from[o + 2] ?? 0];
      };
      // A coarser triangle spans more of the rounded temple and can sink into it.
      // Allow 1 or 3 mm for that chord, under half a pixel at the change of mesh.
      const position = (a: number, b: number): V3 => {
        const p = read(web.points, a, b);
        if (bald === undefined || every === 1) return p;
        const n = read(web.normals, a, b), gap = (every - 1) * k;
        return [p[0] + n[0] * gap, p[1] + n[1] * gap, p[2] + n[2] * gap];
      };
      addGrid(out, {
        rows: shell.rows + 1, cols: web.across, closed: shell.open !== true, flip: false, slot: SLOT.hair, sheet: layer, rect,
        position, normal: (a, b) => read(web.normals, a, b), hold: (a, b) => shell.hold?.(read(web.points, a, b)) ?? skull, shade: () => 1,
        ...(bald === undefined ? {} : { skip: (a: number, b: number) => (a + every) / shell.rows < Math.min(bald(turnOf(shell, b)), bald(turnOf(shell, b + every))) }),
      }, every);
      if (i === 0 && every === 1) tufts(out, shell, web, seed, k, layer, rect);
      // Hairs that have come loose stand over the rest and break its outline.
      if (bald !== undefined || every === 4) return;
      // addGrid asks for each attribute separately. Sample the shortened
      // strand once so its facing, offset and the bones bending it agree.
      interface Tip { key: number; position: V3; normal: V3; hold: Hold }
      let last: Tip | undefined;
      const stray = (row: number, col: number): Tip => {
        const key = row * web.across + col;
        if (last?.key === key) return last;
        // Loose hairs follow the actual cut too. The mesh extends past the
        // ends, particularly over the ears and at the front of a short cut.
        const { locks } = shell, turn = turnOf(shell, col), v = row / shell.rows;
        const cut = (locks.end?.(turn) ?? 1) - 0.44 * locks.fray * (locks.fringe?.(turn) ?? 1) / web.length;
        const at = row * Math.max(0, cut), low = Math.floor(at), high = Math.min(shell.rows, low + 1), f = at - low;
        const p = read(web.points, low, col), q = read(web.points, high, col);
        const a = read(web.normals, low, col), b = read(web.normals, high, col);
        const x = a[0] + f * (b[0] - a[0]), y = a[1] + f * (b[1] - a[1]), z = a[2] + f * (b[2] - a[2]), l = Math.hypot(x, y, z);
        const normal: V3 = l > 1e-8 ? [x / l, y / l, z / l] : a;
        const off = (0.6 + 6.2 * field(seed + i * 31 + 25, (turn + 0.5) * 9, v * 4, 9)) * k * step(0.03, 0.3, v) * (1 - 0.65 * step(0.85, 1, v));
        const position: V3 = [p[0] + f * (q[0] - p[0]) + normal[0] * off, p[1] + f * (q[1] - p[1]) + normal[1] * off, p[2] + f * (q[2] - p[2]) + normal[2] * off];
        last = { key, position, normal, hold: shell.hold?.(position) ?? skull };
        return last;
      };
      addGrid(out, {
        rows: shell.rows + 1, cols: web.across, closed: shell.open !== true, flip: false, slot: SLOT.hair, sheet: layer, loose: true,
        position: (a, b) => stray(a, b).position, normal: (a, b) => stray(a, b).normal, hold: (a, b) => stray(a, b).hold, shade: () => 1,
        // None along the front edge, where the hair itself has thinned out: one alone would run down the cheek as a line of dots.
        ...(shell.open === true ? { skip: (_a: number, b: number) => b === 0 || b + every * 2 >= shell.cols } : {}),
      }, every * 2);
    });
    return out.done();
  });
  return { sheet, meshes };
}

function weave({ shell }: Layer, seed: number, eyes: V3, k: number): Web {
  const { rows, cols } = shell, closed = shell.open !== true, across = closed ? cols : cols + 1;
  const smooth = new Float64Array((rows + 1) * across * 3), points = new Float64Array(smooth.length), normals = new Float64Array(smooth.length);
  for (let i = 0; i <= rows; i++) for (let j = 0; j < across; j++) smooth.set(shell.at(i / rows, turnOf(shell, j)), (i * across + j) * 3);
  if (shell.open === true) easePart(smooth, rows, across);
  if (shell.worn !== undefined) lay(smooth, rows, across, shell.worn, shell.whole === true);
  facings(smooth, rows, across, closed, shell.pole, normals);
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j < across; j++) {
      const v = i / rows, turn = turnOf(shell, j) + 0.5, o = (i * across + j) * 3;
      const lump = (field(seed + 21, turn * 11, v * 6, 11) + field(seed + 22, turn * 23, v * 11, 23) - 1) * shell.rough * step(0, 0.15, v) * (1 - 0.6 * step(0.8, 1, v));
      for (let c = 0; c < 3; c++) points[o + c] = ((smooth[o + c] ?? 0) + (normals[o + c] ?? 0) * lump) * k + (eyes[c] ?? 0);
    }
  facings(points, rows, across, closed, shell.pole, normals);
  return { points, normals, across, length: measure(shell, 'down') };
}

/** At the parting the first few rows bend from the crown to the brow.
 * Round that bend along each lock, leaving the shared roots and the
 * distance from the middle of the skull at each sample unchanged. */
function easePart(points: Float64Array, rows: number, across: number): void {
  const stride = 3 * across, last = Math.ceil(rows * 0.2), p = points.slice(0, (last + 1) * stride);
  for (let i = 1; i < last; i++) for (let j = 0; j < across; j++) {
    const o = i * stride + j * 3, w = 0.25 * (1 - step(0.12, 0.2, i / rows));
    const bend = (c: number): number => {
      const a = p[o + c] ?? 0;
      return a - (MIDDLE[c] ?? 0) + w * ((p[o + c - stride] ?? 0) + (p[o + c + stride] ?? 0) - 2 * a);
    };
    const x = bend(0), y = bend(1), z = bend(2);
    const radius = Math.hypot((p[o] ?? 0) - MIDDLE[0], (p[o + 1] ?? 0) - MIDDLE[1], (p[o + 2] ?? 0) - MIDDLE[2]);
    const k = radius / Math.max(1e-8, Math.hypot(x, y, z));
    points.set([MIDDLE[0] + x * k, MIDDLE[1] + y * k, MIDDLE[2] + z * k], o);
  }
}

/** Lays strands over a garment: they rest on it where they touch it, and lean out over the last few centimetres above that, as hair does that falls over a collar. */
function lay(p: Float64Array, rows: number, across: number, worn: (p: V3) => V3, whole: boolean): void {
  const off = new Float64Array(p.length), at = (o: number, c: number): number => (p[o + c] ?? 0) + (off[o + c] ?? 0);
  for (let round = 0; round < 20; round++)
    for (let r = 1; r <= rows; r++) {
      const i = round % 2 === 0 ? r : rows + 1 - r;
      let most: V3 = [0, 0, 0], far = 0;
      for (let j = 0; j < across; j++) {
        const o = (i * across + j) * 3, up = o - across * 3, down = i === rows ? up : o + across * 3;
        // A push dies out over some four rows.
        for (let c = 0; c < 3; c++) off[o + c] = 0.97 * ((off[up + c] ?? 0) + (off[down + c] ?? 0)) / 2;
        const q = worn([at(o, 0), at(o, 1), at(o, 2)]), by: V3 = [q[0] - (p[o] ?? 0), q[1] - (p[o + 1] ?? 0), q[2] - (p[o + 2] ?? 0)], long = Math.hypot(by[0], by[1], by[2]);
        off.set(by, o);
        if (long > far) [most, far] = [by, long];
      }
      if (whole) for (let j = 0; j < across; j++) off.set(most, (i * across + j) * 3);
    }
  for (let k = 0; k < p.length; k++) p[k] = (p[k] ?? 0) + (off[k] ?? 0);
}

const turnOf = (shell: Shell, col: number): number => {
  const t = shell.open === true ? col / shell.cols : (col / shell.cols) % 1;
  return shell.open === true ? t - 0.5 : t > 0.5 ? t - 1 : t;
};

function facings(p: Float64Array, rows: number, across: number, closed: boolean, pole: V3 | undefined, out: Float64Array): void {
  const at = (i: number, j: number): number => (Math.min(rows, Math.max(0, i)) * across + (closed ? (j + across) % across : Math.min(across - 1, Math.max(0, j)))) * 3;
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j < across; j++) {
      const a = at(i - 1, j), b = at(i + 1, j), c = at(i, j - 1), d = at(i, j + 1), o = at(i, j);
      const u = [(p[b] ?? 0) - (p[a] ?? 0), (p[b + 1] ?? 0) - (p[a + 1] ?? 0), (p[b + 2] ?? 0) - (p[a + 2] ?? 0)] as const;
      const w = [(p[d] ?? 0) - (p[c] ?? 0), (p[d + 1] ?? 0) - (p[c + 1] ?? 0), (p[d + 2] ?? 0) - (p[c + 2] ?? 0)] as const;
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]] as const, l = Math.hypot(n[0], n[1], n[2]);
      const facing = i === 0 && pole !== undefined ? pole : l < 1e-12 ? ([0, 1, 0] as const) : ([n[0] / l, n[1] / l, n[2] / l] as const);
      out[o] = facing[0];
      out[o + 1] = facing[1];
      out[o + 2] = facing[2];
    }
  // The two sides of a parting share the first row, in opposite directions.
  // Give the joined surface a common facing before the locks rise on each side.
  if (!closed) for (let j = 0; j < Math.floor(across / 2); j++) {
    const a = j * 3, b = (across - 1 - j) * 3;
    const x = (out[a] ?? 0) + (out[b] ?? 0), y = (out[a + 1] ?? 0) + (out[b + 1] ?? 0), z = (out[a + 2] ?? 0) + (out[b + 2] ?? 0);
    const l = Math.hypot(x, y, z);
    if (l > 1e-6) {
      out[a] = out[b] = x / l;
      out[a + 1] = out[b + 1] = y / l;
      out[a + 2] = out[b + 2] = z / l;
    }
  }
}

function bakeLocks(sheet: Sheet, { shell, rect }: Layer, web: Web, seed: number): void {
  const { rows, cols } = shell, closed = shell.open !== true, strip = { rows: rows + 1, cols: web.across, closed, flip: false, ids: Int32Array.from({ length: (rows + 1) * web.across }, (_, i) => i) };
  const girth = measure(shell, 'round'), lock = strands(shell.locks, seed, girth, web.length), s: Strand = { high: 0, tone: 0, shade: 1, cover: 1, scalp: 0, own: 0 };
  const facing = sampler(strip, web.normals);
  sheet.bake(rect, {
    rows, cols, closed, flip: false, at: sampler(strip, web.points),
    facing: (row, col, into) => {
      facing(row, col, into);
      const l = Math.hypot(into[0] ?? 0, into[1] ?? 0, into[2] ?? 0) || 1;
      for (let c = 0; c < 3; c++) into[c] = (into[c] ?? 0) / l;
    },
    paint: (row, col, _p, into) => {
      const v = row / rows, turn = turnOf(shell, col);
      lock(v, turn, s);
      // At a whorl many columns converge on one point. Their grooves narrow
      // and become shallower together so the crown has no radial cracks.
      // Both sides of a part grow out of the same line. Ease out the
      // relief and dye variation as they meet, before the hair rises.
      const spread = shell.open === true ? step(0, 7, v * web.length) : shell.pole === undefined ? 1 : step(0, 0.23, v);
      const dense = shell.thin?.(v, turn) ?? 1;
      // Thin growth at the crown and short stubble at the nape let in
      // more light. Leave a continuous band down each column.
      let root = 0;
      if (shell.bald !== undefined && shell.thin !== undefined) {
        // Grey roots share a little more scalp colour than the hair
        // and catch less shine until the thicker growth behind them.
        const near = shell.thin(v - 18 / web.length, turn);
        const left = ((shell.locks.end?.(turn) ?? 1) - v) * web.length;
        const nape = step(0.33, 0.4, Math.abs(turn)) * (1 - step(0, 25, left));
        root = Math.max(1 - 0.17 * dense - 0.83 * near, nape) * (0.61 + 0.37 * s.own);
      }
      into.raise = (shell.locks.lift * s.high * spread * (1 - root)) / 1000;
      into.tint[0] = 0.3 + (s.tone - 0.3) * spread;
      into.tint[1] = Math.max(s.scalp, root);
      into.shade = 0.79 + (s.shade - 0.79) * spread;
      if (shell.bald !== undefined) into.shade += (0.97 - into.shade) * (0.2 + 0.72 * root);
      else into.shade += (0.93 - into.shade) * s.scalp;
      // The smooth crest of a lock catches a narrower highlight than
      // its roots and hollows. Tight curls are too small to shine as one.
      into.tint[2] = shell.locks.curl === undefined ? 0.23 + spread * (0.31 * (0.64 - s.high) + 0.4 * into.tint[1]) : 1;
      // Where the crown is bare, let each lock grow continuously from its root.
      // Using its changing relief as a cutout breaks a single lock into separate islands.
      into.tint[3] = s.cover * (shell.bald === undefined ? step(-0.12, 0.12, dense * 1.2 - 0.12 - s.own) : dense);
    },
  }, 0, SEAMS);
}

/** Mean length down a shell, or its girth where it is widest, in millimetres. */
function measure(shell: Shell, way: 'down' | 'round'): number {
  const gap = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  let best = 0, sum = 0;
  if (way === 'down') {
    for (const turn of [0.02, 0.25, -0.25, 0.45]) for (let i = 0; i < 12; i++) sum += gap(shell.at(i / 12, turn), shell.at((i + 1) / 12, turn)) / 4;
    return sum;
  }
  for (const v of [0.35, 0.6, 0.85]) {
    sum = 0;
    for (let j = 0; j < 24; j++) sum += gap(shell.at(v, j / 24 - 0.5), shell.at(v, (j + 1) / 24 - 0.5));
    best = Math.max(best, sum);
  }
  return best;
}
