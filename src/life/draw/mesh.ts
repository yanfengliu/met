/** A part of a visitor as numbers for the graphics card: made in a worker, drawn by ./people.ts. */
import type { Hold } from '../rig/weights.js';
import { chart } from './atlas.js';
import type { Lie, Rect } from './atlas.js';

export { SLOT, SLOTS } from './slots.js';

export interface Mesh {
  readonly position: Float32Array;
  /** Three and a spare, −32767 to 32767. */
  readonly normal: Int16Array;
  readonly bone: Uint8Array;
  readonly weight: Uint8Array;
  readonly chart: Uint16Array;
  /** Slot, sheet, shade, and what the sheet holds of this surface: 1 its facing as it is, 2 mirrored left to right, 0 nothing, 3 nothing and it takes the slot's second colour, 4 its print alone, 5 loose hairs. */
  readonly kind: Uint8Array;
  readonly index: Uint32Array;
}

export class MeshBuilder {
  private readonly position: number[] = [];
  private readonly normal: number[] = [];
  private readonly bone: number[] = [];
  private readonly weight: number[] = [];
  private readonly chart: number[] = [];
  private readonly kind: number[] = [];
  private readonly index: number[] = [];

  get count(): number {
    return this.position.length / 3;
  }

  vertex(p: ArrayLike<number>, n: ArrayLike<number>, hold: Hold, slot: number, sheet: number, uv: readonly [number, number] | undefined, shade: number, how: 0 | 1 | 2 | 3 | 4 | 5 = 0): number {
    this.position.push(p[0] ?? 0, p[1] ?? 0, p[2] ?? 0);
    for (let c = 0; c < 3; c++) this.normal.push(Math.round(Math.min(1, Math.max(-1, n[c] ?? 0)) * 32767));
    this.normal.push(0);
    // Shares are bytes that add up to 255.
    const shares = hold.share.map((s) => Math.round(s * 255));
    shares[0] = 255 - (shares[1] ?? 0) - (shares[2] ?? 0) - (shares[3] ?? 0);
    this.bone.push(...hold.bone);
    this.weight.push(...shares);
    this.chart.push(Math.round((uv?.[0] ?? 0) * 65535), Math.round((uv?.[1] ?? 0) * 65535));
    this.kind.push(slot, sheet, Math.round(Math.min(1, Math.max(0, shade)) * 255), how);
    return this.count - 1;
  }

  triangle(a: number, b: number, c: number): void {
    if (a !== b && b !== c && a !== c) this.index.push(a, b, c);
  }

  done(): Mesh {
    return {
      position: new Float32Array(this.position), normal: new Int16Array(this.normal), bone: new Uint8Array(this.bone), weight: new Uint8Array(this.weight),
      chart: new Uint16Array(this.chart), kind: new Uint8Array(this.kind), index: new Uint32Array(this.index),
    };
  }
}

/** The finest grid of a surface: points, facings and bones for each row and column. */
export interface Grid {
  /** Points down and across; a closed grid's last column joins its first. */
  readonly rows: number;
  readonly cols: number;
  readonly closed: boolean;
  /** The final ring comes to a single point. Join it as a fan, leaving no hole or zero-area triangles. */
  readonly tip?: boolean;
  readonly flip: boolean;
  readonly position: (row: number, col: number) => ArrayLike<number>;
  readonly normal: (row: number, col: number) => ArrayLike<number>;
  readonly hold: (row: number, col: number) => Hold;
  readonly shade: (row: number, col: number) => number;
  readonly slot: number;
  readonly sheet: number;
  /** Absent for a surface that has no rectangle of its own. */
  readonly rect?: Rect;
  readonly lie?: Lie;
  /** The rectangle was drawn for the other side of the body. */
  readonly mirrored?: boolean;
  /** Without a rectangle: takes the slot's second colour, as buttons do. */
  readonly second?: boolean;
  /** Without a rectangle: where on the sheet its print is found; a closed grid's last column comes after its others. */
  readonly print?: (row: number, col: number) => readonly [number, number];
  /** Without a rectangle, on bare skin: how much blood shows (0 to 1), and whether it is a nail. */
  readonly flush?: (row: number, col: number) => readonly [blood: number, nail: number];
  /** Without a rectangle: a sheaf of loose hairs, drawn by the shader along the rows. */
  readonly loose?: boolean;
  /** Leaves out quads that are always covered. A quad runs from its nearest row and column to its farthest, which in the coarser meshes lie far apart. */
  readonly skip?: (row: number, col: number, toRow: number, toCol: number) => boolean;
}

/** Adds a grid to a mesh, taking every `step`-th row and column. */
export function addGrid(out: MeshBuilder, g: Grid, step: number): void {
  const down = Math.max(1, Math.round((g.rows - 1) / step)), over = Math.max(g.closed ? 3 : 1, Math.round((g.closed ? g.cols : g.cols - 1) / step));
  const rowAt = (i: number): number => Math.round((i * (g.rows - 1)) / down), colAt = (j: number): number => Math.round((j * (g.closed ? g.cols : g.cols - 1)) / over);
  const ids = new Int32Array((down + 1) * (over + 1)).fill(-1), how = g.rect === undefined ? (g.loose === true ? 5 : g.print !== undefined ? 4 : g.second === true ? 3 : 0) : g.mirrored === true ? 2 : 1;
  const point = (i: number, j: number): number => {
    if (i === down && g.tip === true) j = 0;
    const k = i * (over + 1) + j;
    if (ids[k] !== -1) return ids[k] ?? 0;
    const row = rowAt(i), full = colAt(j), col = g.closed ? full % g.cols : full;
    const uv = g.rect === undefined ? (g.loose === true ? [full / g.cols, row / (g.rows - 1)] as const : g.print?.(row, full) ?? g.flush?.(row, col)) : chart(g.rect, g.rows - 1, g.closed ? g.cols : g.cols - 1, row, full, g.lie);
    return (ids[k] = out.vertex(g.position(row, col), g.normal(row, col), g.hold(row, col), g.slot, g.sheet, uv, g.shade(row, col), how));
  };
  for (let i = 0; i < down; i++)
    for (let j = 0; j < over; j++) {
      if (g.skip?.(rowAt(i), colAt(j), rowAt(i + 1), colAt(j + 1)) === true) continue;
      const a = point(i, j), b = point(i, j + 1), c = point(i + 1, j), d = point(i + 1, j + 1);
      if (g.flip) {
        out.triangle(a, b, c);
        out.triangle(b, d, c);
      } else {
        out.triangle(a, c, b);
        out.triangle(b, c, d);
      }
    }
}
