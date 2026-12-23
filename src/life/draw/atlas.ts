/**
 * Every surface of a visitor is a grid, and every grid has a rectangle on a sheet that holds what is finer than its mesh:
 * the way the surface faces in the build pose, how much sky its creases see, and where its other colours lie. The coarser meshes of the same part use the same rectangle, so a change of mesh does not show.
 */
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

export interface Surface {
  /** Intervals of the finest mesh down and across. */
  readonly rows: number;
  readonly cols: number;
  readonly lie?: Lie;
  readonly closed: boolean;
  readonly flip: boolean;
  /** Metres in the build pose, for whole and broken rows and columns. */
  readonly at: (row: number, col: number, into: Float64Array) => void;
  /** The way it faces, when the surface goes on beyond this grid. */
  readonly facing?: (row: number, col: number, into: Float64Array) => void;
  readonly paint?: (row: number, col: number, place: Float64Array, into: Paint) => void;
  /** The first tint is a print, whose edges are drawn as soft as a texel. */
  readonly printed?: boolean;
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

  bake(rect: Rect, s: Surface, crevice = 1): void {
    const { w, h } = rect, n = w * h, along = rect.turned === true ? w : h, across = rect.turned === true ? h : w;
    const place = new Float32Array(n * 3), face = new Float32Array(n * 3), raise = new Float32Array(n), shade = new Float32Array(n);
    const p = new Float64Array(3), paint: Paint = { raise: 0, tint: [0, 0, 0, 0], shade: 1 };
    const rowOf = (k: number): number => ((Math.min(along - MARGIN - 1, Math.max(MARGIN, k)) - MARGIN) / (along - 2 * MARGIN - 1)) * s.rows;
    const colOf = (k: number): number => {
      const t = (k - MARGIN) / (across - 2 * MARGIN - 1);
      return columnAt(s.closed ? t - Math.floor(t) : Math.min(1, Math.max(0, t)), s.cols, s.lie);
    };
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
    if (s.printed === true) this.soften(rect, along, across, (i, j) => {
      const row = rowOf(i), col = colOf(j);
      s.at(row, col, p);
      paint.tint[0] = 0;
      s.paint?.(row, col, p, paint);
      return Math.min(1, Math.max(0, paint.tint[0]));
    });
    if (s.facing === undefined) facings(place, along, across, s.flip, face);
    if (relief) {
      emboss(place, face, raise, along, across);
      for (let k = 0; k < n * 3; k++) place[k] = (place[k] ?? 0) + (face[k] ?? 0) * (raise[Math.floor(k / 3)] ?? 0);
    }
    if (crevice > 0) crevices(place, face, shade, along, across, crevice);
    for (let i = 0; i < along; i++)
      for (let j = 0; j < across; j++) {
        const k = i * across + j, t = this.texel(rect, i, j) * 4;
        // A quarter-step of ordered noise hides the steps of a byte on smooth skin.
        const dither = (((i * 5 + j * 3) % 8) - 3.5) / 8;
        for (let c = 0; c < 3; c++) this.facing[t + c] = Math.round(Math.min(255, Math.max(0, 127.5 + 127.5 * (face[k * 3 + c] ?? 0) + dither)));
        this.facing[t + 3] = Math.round(Math.min(1, Math.max(0, shade[k] ?? 1)) * 255);
      }
  }

  /** Gives each texel on the edge of a print the mean of four places in it: a stripe that runs aslant over stretched texels would show teeth. */
  private soften(rect: Rect, along: number, across: number, share: (i: number, j: number) => number): void {
    const was = Float32Array.from({ length: along * across }, (_, k) => this.tint[this.texel(rect, Math.floor(k / across), k % across) * 4] ?? 0), sum = new Float32Array(across);
    const edge = (i: number, j: number): boolean => {
      const own = was[i * across + j] ?? 0, step = (k: number): number => Math.abs(own - (was[k] ?? own));
      return Math.max(i > 0 ? step((i - 1) * across + j) : 0, i < along - 1 ? step((i + 1) * across + j) : 0, j > 0 ? step(i * across + j - 1) : 0, j < across - 1 ? step(i * across + j + 1) : 0) > 24;
    };
    for (let i = 0; i < along; i++) {
      sum.fill(-1);
      // Row by row: a garment's points are laid ready for one row at a time.
      for (const a of [-0.25, 0.25]) for (let j = 0; j < across; j++) if (edge(i, j)) sum[j] = Math.max(0, sum[j] ?? 0) + share(i + a, j - 0.25) + share(i + a, j + 0.25);
      for (let j = 0; j < across; j++) if ((sum[j] ?? -1) >= 0) this.tint[this.texel(rect, i, j) * 4] = Math.round(((sum[j] ?? 0) / 4) * 255);
    }
  }

  private texel(r: Rect, i: number, j: number): number {
    return r.turned === true ? (r.y + j) * SHEET_W + r.x + i : (r.y + i) * SHEET_W + r.x + j;
  }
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
      let gx = 0, gy = 0, gz = 0;
      for (const [from, to, rise] of [[a, b, du], [c, d, dv]] as const) {
        const x = (p[to * 3] ?? 0) - (p[from * 3] ?? 0), y = (p[to * 3 + 1] ?? 0) - (p[from * 3 + 1] ?? 0), z = (p[to * 3 + 2] ?? 0) - (p[from * 3 + 2] ?? 0), l2 = x * x + y * y + z * z + 1e-12;
        gx += (x * rise) / l2;
        gy += (y * rise) / l2;
        gz += (z * rise) / l2;
      }
      const x = (n[k * 3] ?? 0) - gx, y = (n[k * 3 + 1] ?? 0) - gy, z = (n[k * 3 + 2] ?? 0) - gz, l = Math.sqrt(x * x + y * y + z * z);
      n[k * 3] = x / l;
      n[k * 3 + 1] = y / l;
      n[k * 3 + 2] = z / l;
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
    for (let l = 0; l < lines; l++)
      for (let c = 0; c < 3; c++) {
        const at = (i: number): number => from[(l * lineStep + Math.min(length - 1, Math.max(0, i)) * stepBy) * 3 + c] ?? 0;
        let sum = 0;
        for (let i = -reach; i <= reach; i++) sum += at(i);
        for (let i = 0; i < length; i++) {
          to[(l * lineStep + i * stepBy) * 3 + c] = sum / size;
          sum += at(i + reach + 1) - at(i - reach);
        }
      }
  };
  pass(p, mid, rows, cols, cols, 1);
  pass(mid, out, cols, rows, 1, cols);
  return out;
}
