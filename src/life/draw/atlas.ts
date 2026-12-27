/**
 * Every surface of a visitor is a grid, and every grid has a rectangle on a sheet that holds what is finer than its mesh:
 * the way the surface faces in the build pose, how much sky its creases see, and where its other colours lie. The coarser meshes of the same part use the same rectangle, so a change of mesh does not show.
 */
import { hollows } from './hollows.js';

export const SHEET_W = 512;
export const SHEET_H = 256;
/** Texels round each rectangle that repeat or carry on its edge, so that smaller copies of the sheet do not bleed. */
const MARGIN = 4;

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  /** Rows run along the sheet's width. */
  readonly turned?: boolean;
}

/** What a place on a surface shows. `raise` is metres outward; the four tints mean what the part's material says; `shade` is 1 in the open. */
export interface Paint {
  raise: number;
  tint: [number, number, number, number];
  shade: number;
}

/** Where whole columns lie across a rectangle, 0 to 1, for a surface whose columns are not about equally wide: one more number than there are columns. */
export type Lie = ArrayLike<number>;

/** How a surface lies on its rectangle. */
export interface Grid {
  /** Intervals of the finest mesh down and across. */
  readonly rows: number;
  readonly cols: number;
  readonly lie?: Lie;
  readonly closed: boolean;
}

export interface Surface extends Grid {
  readonly flip: boolean;
  /** Metres in the build pose, for whole and broken rows and columns. */
  readonly at: (row: number, col: number, into: Float64Array) => void;
  /** The way it faces, when the surface goes on beyond this grid. */
  readonly facing?: (row: number, col: number, into: Float64Array) => void;
  readonly paint?: (row: number, col: number, place: Float64Array, into: Paint) => void;
  /** Whether the first and the last row are another strip's too: what stands out there dies down toward them, or the two would meet in a line. */
  readonly joined?: readonly [first: boolean, last: boolean];
  /** The first tint alone, 0 to 1, where that is a print or a thread: its edges are drawn as soft as a texel. */
  readonly print?: (row: number, col: number) => number;
  /** Sky left by folds and by the body nearby, when the points know it better than the sheet can. */
  readonly open?: (row: number, col: number) => number;
}

/** What a sheet hands to the graphics card. */
export interface Picture {
  readonly facing: Uint8Array;
  readonly tint: Uint8Array;
}

export class Sheet implements Picture {
  /** Facing (three bytes) and shade. */
  readonly facing = new Uint8Array(SHEET_W * SHEET_H * 4).fill(128);
  readonly tint = new Uint8Array(SHEET_W * SHEET_H * 4);

  /** `crevice`: how much dents darken by their depth. `reach`: metres over which a place looks for what stands higher (./hollows.ts), and `turn` how far it then faces its open side. */
  bake(rect: Rect, s: Surface, crevice = 1, reach: readonly number[] = [], turn = 0.5): void {
    const { along, across, rowOf, colOf } = ruler(rect, s), n = along * across;
    const place = new Float32Array(n * 3), face = new Float32Array(n * 3), raise = new Float32Array(n), shade = new Float32Array(n);
    const p = new Float64Array(3), paint: Paint = { raise: 0, tint: [0, 0, 0, 0], shade: 1 };
    let relief = false;
    for (let i = 0; i < along; i++) {
      const row = rowOf(i);
      for (let j = 0; j < across; j++) {
        const k = i * across + j, col = colOf(j);
        s.at(row, col, p);
        place[k * 3] = p[0] ?? 0;
        place[k * 3 + 1] = p[1] ?? 0;
        place[k * 3 + 2] = p[2] ?? 0;
        paint.raise = 0;
        paint.shade = 1;
        paint.tint[0] = paint.tint[1] = paint.tint[2] = paint.tint[3] = 0;
        s.paint?.(row, col, p, paint);
        raise[k] = paint.raise;
        if (paint.raise !== 0) relief = true;
        shade[k] = paint.shade * (s.open?.(row, col) ?? 1);
        const t = this.texel(rect, i, j) * 4;
        for (let c = 0; c < 4; c++) this.tint[t + c] = Math.round(Math.min(1, Math.max(0, paint.tint[c] ?? 0)) * 255);
        if (s.facing !== undefined) {
          s.facing(row, col, p);
          face[k * 3] = p[0] ?? 0;
          face[k * 3 + 1] = p[1] ?? 0;
          face[k * 3 + 2] = p[2] ?? 0;
        }
      }
    }
    const { print } = s;
    if (print !== undefined) this.soften(rect, along, across, (i, j) => share(print(rowOf(i), colOf(j))));
    if (s.facing === undefined) facings(place, along, across, s.flip, face);
    const calm = s.joined === undefined ? undefined : { face: face.slice(), shade: shade.slice() };
    if (relief) {
      emboss(place, face, raise, along, across);
      for (let k = 0; k < n * 3; k++) place[k] = (place[k] ?? 0) + (face[k] ?? 0) * (raise[Math.floor(k / 3)] ?? 0);
    }
    if (crevice > 0) crevices(place, face, shade, along, across, crevice);
    if (reach.length > 0) hollows(place, face, shade, along, across, [MARGIN, s.closed ? 0 : MARGIN], reach, turn);
    if (calm !== undefined && s.joined !== undefined) quiet(face, shade, calm, along, across, s.joined);
    carry(face, shade, along, across, s.closed);
    for (let i = 0; i < along; i++)
      for (let j = 0; j < across; j++) {
        const k = i * across + j, t = this.texel(rect, i, j) * 4;
        // A quarter-step of ordered noise hides the steps of a byte on smooth skin.
        const dither = (((i * 5 + j * 3) % 8) - 3.5) / 8;
        for (let c = 0; c < 3; c++) this.facing[t + c] = Math.round(Math.min(255, Math.max(0, 127.5 + 127.5 * (face[k * 3 + c] ?? 0) + dither)));
        this.facing[t + 3] = Math.round(Math.min(1, Math.max(0, shade[k] ?? 1)) * 255);
      }
  }

  /** The same cloth in another print: which way it faces and how much sky it sees are `like`'s, and the first tint alone is painted anew. */
  reprint(like: Sheet, rect: Rect, s: Grid, print: (row: number, col: number) => number): void {
    const { along, across, rowOf, colOf } = ruler(rect, s);
    for (let i = 0; i < along; i++) {
      const row = rowOf(i);
      for (let j = 0; j < across; j++) {
        const t = this.texel(rect, i, j) * 4;
        for (let c = 0; c < 4; c++) {
          this.facing[t + c] = like.facing[t + c] ?? 0;
          this.tint[t + c] = c === 0 ? Math.round(share(print(row, colOf(j))) * 255) : like.tint[t + c] ?? 0;
        }
      }
    }
    this.soften(rect, along, across, (i, j) => share(print(rowOf(i), colOf(j))));
  }

  /** Gives each texel on the edge of a print the mean of four places in it: a stripe that runs aslant over stretched texels would show teeth. */
  private soften(rect: Rect, along: number, across: number, share: (i: number, j: number) => number): void {
    const was = new Uint8Array(along * across), sum = new Float32Array(across), edges: number[] = [];
    for (let i = 0; i < along; i++) for (let j = 0; j < across; j++) was[i * across + j] = this.tint[this.texel(rect, i, j) * 4] ?? 0;
    for (let i = 0; i < along; i++) {
      edges.length = 0;
      for (let j = 0; j < across; j++) {
        const k = i * across + j, own = was[k] ?? 0;
        if ((i > 0 && Math.abs(own - (was[k - across] ?? 0)) > 24) || (i < along - 1 && Math.abs(own - (was[k + across] ?? 0)) > 24) || (j > 0 && Math.abs(own - (was[k - 1] ?? 0)) > 24) || (j < across - 1 && Math.abs(own - (was[k + 1] ?? 0)) > 24)) edges.push(j);
      }
      if (edges.length === 0) continue;
      sum.fill(0);
      // Row by row: a garment's points are laid ready for one row at a time.
      for (const a of [-0.25, 0.25]) for (const j of edges) sum[j] = (sum[j] ?? 0) + share(i + a, j - 0.25) + share(i + a, j + 0.25);
      for (const j of edges) this.tint[this.texel(rect, i, j) * 4] = Math.round(((sum[j] ?? 0) / 4) * 255);
    }
  }

  private texel(r: Rect, i: number, j: number): number {
    return r.turned === true ? (r.y + j) * SHEET_W + r.x + i : (r.y + i) * SHEET_W + r.x + j;
  }
}

const share = (v: number): number => Math.min(1, Math.max(0, v));

/** A rectangle's texels along the rows and across them, and the row and the column of the surface that each of them shows. */
function ruler({ w, h, turned }: Rect, s: Grid): { readonly along: number; readonly across: number; readonly rowOf: (k: number) => number; readonly colOf: (k: number) => number } {
  const along = turned === true ? w : h, across = turned === true ? h : w;
  // The surface can space columns unevenly, but every row shares that spacing.
  const column = (k: number): number => {
    const t = (k - MARGIN) / (across - 2 * MARGIN - 1);
    return columnAt(s.closed ? t - Math.floor(t) : share(t), s.cols, s.lie);
  };
  const centres = new Float64Array(across);
  for (let j = 0; j < across; j++) centres[j] = column(j);
  return {
    along, across,
    rowOf: (k) => ((Math.min(along - MARGIN - 1, Math.max(MARGIN, k)) - MARGIN) / (along - 2 * MARGIN - 1)) * s.rows,
    colOf: (k) => Number.isInteger(k) ? (centres[k] ?? 0) : column(k),
  };
}

/** The column at a place across a rectangle, and the place of a column. */
export function columnAt(t: number, cols: number, lie?: Lie): number {
  if (lie === undefined) return t * cols;
  let j = 0;
  while (j < cols - 1 && (lie[j + 1] ?? 1) <= t) j++;
  const from = lie[j] ?? 0;
  return j + (t - from) / ((lie[j + 1] ?? 1) - from);
}
export function placeOf(col: number, cols: number, lie?: Lie): number {
  if (lie === undefined) return col / cols;
  const j = Math.min(cols - 1, Math.max(0, Math.floor(col))), from = lie[j] ?? 0;
  return from + ((lie[j + 1] ?? 1) - from) * (col - j);
}

/** Where a row and column of the finest mesh lie on the sheet, 0 to 1. */
export function chart(rect: Rect, rows: number, cols: number, row: number, col: number, lie?: Lie): readonly [number, number] {
  const turned = rect.turned === true, along = turned ? rect.w : rect.h, across = turned ? rect.h : rect.w;
  const i = MARGIN + (row / rows) * (along - 2 * MARGIN - 1) + 0.5, j = MARGIN + placeOf(col, cols, lie) * (across - 2 * MARGIN - 1) + 0.5;
  return turned ? [(rect.x + i) / SHEET_W, (rect.y + j) / SHEET_H] : [(rect.x + j) / SHEET_W, (rect.y + i) / SHEET_H];
}

function facings(p: Float32Array, rows: number, cols: number, flip: boolean, out: Float32Array): void {
  for (let i = 0; i < rows; i++) {
    const up = Math.max(0, i - 1) * cols, down = Math.min(rows - 1, i + 1) * cols;
    for (let j = 0; j < cols; j++) {
      const a = (up + j) * 3, b = (down + j) * 3, c = (i * cols + Math.max(0, j - 1)) * 3, d = (i * cols + Math.min(cols - 1, j + 1)) * 3, k = (i * cols + j) * 3;
      const ux = (p[b] ?? 0) - (p[a] ?? 0), uy = (p[b + 1] ?? 0) - (p[a + 1] ?? 0), uz = (p[b + 2] ?? 0) - (p[a + 2] ?? 0);
      const vx = (p[d] ?? 0) - (p[c] ?? 0), vy = (p[d + 1] ?? 0) - (p[c + 1] ?? 0), vz = (p[d + 2] ?? 0) - (p[c + 2] ?? 0);
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = (flip ? -1 : 1) / (Math.sqrt(x * x + y * y + z * z) + 1e-18);
      out[k] = x * l;
      out[k + 1] = y * l;
      out[k + 2] = z * l;
    }
  }
}

/** Tilts the facings by the slope of the relief. */
function emboss(p: Float32Array, n: Float32Array, h: Float32Array, rows: number, cols: number): void {
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      const k = i * cols + j, a = Math.max(0, i - 1) * cols + j, b = Math.min(rows - 1, i + 1) * cols + j, c = i * cols + Math.max(0, j - 1), d = i * cols + Math.min(cols - 1, j + 1);
      const du = (h[b] ?? 0) - (h[a] ?? 0), dv = (h[d] ?? 0) - (h[c] ?? 0);
      if (du === 0 && dv === 0) continue;
      const ux = (p[b * 3] ?? 0) - (p[a * 3] ?? 0), uy = (p[b * 3 + 1] ?? 0) - (p[a * 3 + 1] ?? 0), uz = (p[b * 3 + 2] ?? 0) - (p[a * 3 + 2] ?? 0), u = du / (ux * ux + uy * uy + uz * uz + 1e-12);
      const vx = (p[d * 3] ?? 0) - (p[c * 3] ?? 0), vy = (p[d * 3 + 1] ?? 0) - (p[c * 3 + 1] ?? 0), vz = (p[d * 3 + 2] ?? 0) - (p[c * 3 + 2] ?? 0), v = dv / (vx * vx + vy * vy + vz * vz + 1e-12);
      const x = (n[k * 3] ?? 0) - ux * u - vx * v, y = (n[k * 3 + 1] ?? 0) - uy * u - vy * v, z = (n[k * 3 + 2] ?? 0) - uz * u - vz * v, l = Math.sqrt(x * x + y * y + z * z);
      n[k * 3] = x / l;
      n[k * 3 + 1] = y / l;
      n[k * 3 + 2] = z / l;
    }
}

/** Texel rows over which a relief dies down toward a join. */
const QUIET = 7;
function quiet(face: Float32Array, shade: Float32Array, calm: { readonly face: Float32Array; readonly shade: Float32Array }, rows: number, cols: number, joined: readonly [boolean, boolean]): void {
  for (const [k, on] of joined.entries())
    for (let e = 0; on && e < QUIET; e++) {
      const i = k === 0 ? MARGIN + e : rows - MARGIN - 1 - e, w = (1 - e / QUIET) ** 1.5;
      for (let j = 0; j < cols; j++) {
        const at = i * cols + j;
        shade[at] = (shade[at] ?? 1) * (1 - w) + (calm.shade[at] ?? 1) * w;
        for (let c = at * 3; c < at * 3 + 3; c++) face[c] = (face[c] ?? 0) * (1 - w) + (calm.face[c] ?? 0) * w;
        const o = at * 3, l = Math.hypot(face[o] ?? 0, face[o + 1] ?? 0, face[o + 2] ?? 0) || 1;
        for (let c = o; c < o + 3; c++) face[c] = (face[c] ?? 0) / l;
      }
    }
}

/** The margin goes on as the edge ends: smaller copies of the sheet mix the two, and an edge that faces another way than the strip that goes on beyond it would show as a line. */
function carry(face: Float32Array, shade: Float32Array, rows: number, cols: number, closed: boolean): void {
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      const r = Math.min(rows - MARGIN - 1, Math.max(MARGIN, i)), c = closed ? j : Math.min(cols - MARGIN - 1, Math.max(MARGIN, j));
      if (r === i && c === j) continue;
      const to = i * cols + j, from = r * cols + c;
      shade[to] = shade[from] ?? 1;
      for (let k = 0; k < 3; k++) face[to * 3 + k] = face[from * 3 + k] ?? 0;
    }
}

/** Darkens what lies lower than its surroundings, near and a little farther off: the share of sky a crease loses. */
function crevices(p: Float32Array, n: Float32Array, shade: Float32Array, rows: number, cols: number, strength: number): void {
  for (const [reach, share] of [[3, 0.55], [9, 0.75]] as const) {
    const soft = blur(p, rows, cols, reach);
    for (let k = 0; k < rows * cols; k++) {
      const x = (soft[k * 3] ?? 0) - (p[k * 3] ?? 0), y = (soft[k * 3 + 1] ?? 0) - (p[k * 3 + 1] ?? 0), z = (soft[k * 3 + 2] ?? 0) - (p[k * 3 + 2] ?? 0);
      const deep = x * (n[k * 3] ?? 0) + y * (n[k * 3 + 1] ?? 0) + z * (n[k * 3 + 2] ?? 0);
      if (deep <= 0) continue;
      const i = Math.floor(k / cols), j = k % cols;
      const a = Math.max(0, i - reach) * cols + j, b = Math.min(rows - 1, i + reach) * cols + j;
      const span = Math.hypot((p[b * 3] ?? 0) - (p[a * 3] ?? 0), (p[b * 3 + 1] ?? 0) - (p[a * 3 + 1] ?? 0), (p[b * 3 + 2] ?? 0) - (p[a * 3 + 2] ?? 0)) / 2 + 0.002;
      // A groove as deep as `d` against its half width still sees 1 / √(1 + d²) of the sky; what lies under its surroundings on average lies about twice that under the rim, and light also comes back from the walls.
      const d = strength * share * 4 * (deep / span);
      shade[k] = (shade[k] ?? 1) / Math.sqrt(1 + d * d);
    }
  }
}

function blur(p: Float32Array, rows: number, cols: number, reach: number): Float32Array {
  const mid = new Float32Array(p.length), out = new Float32Array(p.length), size = 2 * reach + 1;
  const pass = (from: Float32Array, to: Float32Array, lines: number, length: number, lineStep: number, stepBy: number): void => {
    // Keep the three rolling sums together so each texel needs just one pair of indices.
    const stride = 3 * stepBy;
    for (let l = 0; l < lines; l++) {
      const start = l * lineStep * 3;
      let x = 0, y = 0, z = 0;
      for (let i = -reach; i <= reach; i++) {
        const k = start + Math.min(length - 1, Math.max(0, i)) * stride;
        x += from[k] ?? 0;
        y += from[k + 1] ?? 0;
        z += from[k + 2] ?? 0;
      }
      for (let i = 0; i < length; i++) {
        const k = start + i * stride, a = start + Math.max(0, i - reach) * stride, b = start + Math.min(length - 1, i + reach + 1) * stride;
        to[k] = x / size;
        to[k + 1] = y / size;
        to[k + 2] = z / size;
        x += (from[b] ?? 0) - (from[a] ?? 0);
        y += (from[b + 1] ?? 0) - (from[a + 1] ?? 0);
        z += (from[b + 2] ?? 0) - (from[a + 2] ?? 0);
      }
    }
  };
  pass(p, mid, rows, cols, cols, 1);
  pass(mid, out, cols, rows, 1, cols);
  return out;
}
